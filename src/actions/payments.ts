'use server';
/* Money received from clients, written down by the office. It only records payments; nothing is charged here. */
import { revalidatePath } from 'next/cache';
import { eq, sum } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { agreedTotal, code, dateInput, MAX_PRICE, PAY_METHODS, rupees, validId } from '@/lib/format';
import { notify, str } from '@/lib/mutate';
import type { Result } from './portal';

const done = (message: string): Result => { revalidatePath('/', 'layout'); return { ok: true, message }; };
const fail = (error: string): Result => ({ error });
const log = (requestId: number, status: string, by: string) => db.insert(s.events).values({ requestId, status, by, note: '' }); // no amounts in the log

export async function addPayment(requestId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail('Please sign in again.');
  const amount = Number(str(fd, 'amount')), method = str(fd, 'method'), paidOn = str(fd, 'paidOn');
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_PRICE) return fail('Please enter the amount in whole rupees.');
  if (!PAY_METHODS.includes(method)) return fail('Please choose how it was paid.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || isNaN(+new Date(paidOn)) || paidOn > dateInput(new Date())) return fail('Please choose the day it was paid, today or earlier.');
  if (validId(requestId) === null) return fail('Request not found.');
  const res = await db.transaction(async tx => {
    const [r] = await tx.select().from(s.requests).where(eq(s.requests.id, requestId)).for('update'); // two payments at once cannot pass the total
    if (!r) return 'Request not found.';
    if (r.status === 'cancelled') return 'This request was cancelled.';
    const total = agreedTotal({ price: r.price, discount: r.priceDiscount }, await tx.select().from(s.quotations).where(eq(s.quotations.requestId, requestId)));
    if (total !== null) {
      const [{ paid }] = await tx.select({ paid: sum(s.payments.amount) }).from(s.payments).where(eq(s.payments.requestId, requestId));
      const left = total - Number(paid ?? 0);
      if (amount > left) return left > 0 ? `Only ${rupees(left)} is left to pay for this job.` : 'This job is already paid in full.';
    }
    await tx.insert(s.payments).values({ requestId, amount, method, paidOn, note: str(fd, 'note').slice(0, 200), addedBy: a.name });
    return r;
  });
  if (typeof res === 'string') return fail(res);
  await log(requestId, 'payment_added', a.name);
  await notify(`client:${res.clientId}`, `We received your payment of ${rupees(amount)} for ${code(requestId)}. Thank you!`, `/client/requests/${requestId}#payments`);
  return done(`Payment of ${rupees(amount)} saved`);
}

/** Office: takes back a payment that was entered by mistake. */
export async function removePayment(id: number): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail('Please sign in again.');
  const [p] = validId(id) === null ? [] : await db.delete(s.payments).where(eq(s.payments.id, id)).returning();
  if (!p) return fail('Payment not found.');
  await log(p.requestId, 'payment_removed', a.name);
  return done('Payment removed');
}
