'use server';
/* Quotations: the office sends one for a request, the client accepts or declines it. Every action re-checks the signed-in user. */
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient } from '@/lib/auth';
import { quotationAcceptedEmail, quotationEmail } from '@/lib/email-templates';
import { fmtDate, fmtTime, MAX_PRICE, OPEN, quoteCode, quoteTotal, rupees, validId } from '@/lib/format';
import { adminInbox, appUrl, sendMail } from '@/lib/mail';
import { notify, str } from '@/lib/mutate';
import { getRequests } from '@/lib/queries';
import { noInbox } from '@/lib/validate';
import type { Result } from './portal';

const done = (message: string): Result => { revalidatePath('/', 'layout'); return { ok: true, message }; };
const fail = (error: string): Result => ({ error });
const find = async (id: number) => (validId(id) === null ? undefined : (await getRequests(eq(s.requests.id, id)))[0]);
const log = (requestId: number, status: string, by: string, note: string) => db.insert(s.events).values({ requestId, status, by, note });

/** Office: sends a quotation. It takes the place of one the client has not answered yet. */
export async function sendQuotation(requestId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail('Please sign in again.');
  const r = await find(requestId);
  if (!r) return fail('Request not found.');
  if (!OPEN.includes(r.status)) return fail('This request is finished, so it cannot get a quotation.');
  const amount = Number(str(fd, 'amount'));
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_PRICE) return fail('Please enter the amount in whole rupees.');
  const kind = str(fd, 'discountKind'), value = Number(str(fd, 'discountValue'));
  let discount = 0, discountPercent: number | null = null;
  if (kind === 'percent') {
    if (!(value > 0 && value < 100)) return fail('The discount must be more than 0 and less than 100 percent.');
    discountPercent = Math.round(value * 100) / 100;
    discount = Math.round(amount * discountPercent / 100);
  } else if (kind === 'rupees') {
    if (!Number.isInteger(value) || value < 1) return fail('Please enter the discount in whole rupees.');
    discount = value;
  }
  if (discount >= amount) return fail('The discount must be smaller than the amount.');
  const note = str(fd, 'note').slice(0, 1000);
  const q = s.quotations;
  let id: number;
  try {
    id = await db.transaction(async tx => {
      await tx.update(q).set({ status: 'replaced' }).where(and(eq(q.requestId, r.id), eq(q.status, 'sent')));
      const [row] = await tx.insert(q).values({ requestId: r.id, amount, discount, discountPercent, note, sentBy: a.name }).returning({ id: q.id });
      return row.id;
    });
  } catch { // the database allows one waiting or accepted quotation per request
    return fail('This request already has an accepted quotation, or someone else has just sent one. Please reload the page.');
  }
  await log(r.id, 'quote_sent', a.name, quoteCode(id)); // no amounts here: the log is not the place for prices
  await notify(`client:${r.clientId}`, `New quotation for ${r.code}: ${r.title}`, `/client/requests/${r.id}#quotation`);
  const [c] = await db.select({ name: s.clients.contactName, email: s.clients.email, blocked: s.clients.blockedAt }).from(s.clients).where(eq(s.clients.id, r.clientId));
  if (c && !c.blocked && !noInbox(c.email)) {
    const mail = quotationEmail({
      contactName: c.name, quote: quoteCode(id), number: r.code, service: r.title, amount: rupees(amount), discount: discount ? `${rupees(discount)}${discountPercent ? ` (${discountPercent}%)` : ''}` : '',
      total: rupees(amount - discount), note, url: `${appUrl()}/client/requests/${r.id}#quotation`,
    });
    after(() => sendMail({ to: c.email, replyTo: adminInbox(), subject: `Quotation ${quoteCode(id)} for ${r.code}: ${r.title}`, ...mail }));
  }
  return done(`${quoteCode(id)} sent to the client`);
}

/** Client: accepts or declines the quotation on their screen. */
export async function answerQuotation(quotationId: number, accept: boolean, fd?: FormData): Promise<Result> {
  const c = await currentClient(); if (!c) return fail('Please sign in again.');
  const q = s.quotations;
  const [quote] = validId(quotationId) === null ? [] : await db.select().from(q).where(eq(q.id, quotationId));
  const r = quote && await find(quote.requestId);
  if (!r || r.clientId !== c.id) return fail('Quotation not found.');
  if (!OPEN.includes(r.status)) return fail('This request is finished, so the quotation can no longer be answered.');
  const reason = accept || !fd ? '' : str(fd, 'reason').slice(0, 500);
  const at = new Date();
  // only while it is waiting: not twice, and not after the office sent a newer one
  const [row] = await db.update(q).set({ status: accept ? 'accepted' : 'declined', answeredBy: c.contactName, answeredAt: at, answerNote: reason || null })
    .where(and(eq(q.id, quote.id), eq(q.status, 'sent'))).returning();
  if (!row) return fail('This quotation has just changed. Please reload the page and check it again.');
  const ref = quoteCode(row.id);
  await log(r.id, accept ? 'quote_accepted' : 'quote_declined', c.contactName, reason ? `${ref}: ${reason}` : ref);
  await notify('admin', `${c.name} ${accept ? 'accepted' : 'declined'} quotation ${ref} for ${r.code}${reason ? `: ${reason}` : ''}`, `/admin/requests/${r.id}#quotation`);
  if (accept) {
    const mail = quotationAcceptedEmail({
      companyName: c.name, contactName: c.contactName, quote: ref, number: r.code, service: r.title, total: rupees(quoteTotal(row)), accepted: `${fmtDate(at)}, ${fmtTime(at)}`, url: `${appUrl()}/admin/requests/${r.id}#quotation`,
    });
    after(() => sendMail({ to: adminInbox(), subject: `${c.name} accepted quotation ${ref} for ${r.code}`, ...mail, replyTo: { name: c.contactName, address: c.email } }));
  }
  return done(accept ? `Quotation ${ref} accepted. Thank you!` : `Quotation ${ref} declined. We have told the office.`);
}
