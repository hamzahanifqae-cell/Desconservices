'use server';
/* The offer banner on the client's front page, with its discounts. Office only: every action re-checks the signed-in admin. */
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { str } from '@/lib/mutate';
import type { Result } from './portal';

const done = (message: string): Result => { revalidatePath('/', 'layout'); return { ok: true, message }; };
const fail = (error: string): Result => ({ error });
/** A discount from the form: null when empty or 0, undefined when it is not allowed. */
const percentOf = (text: string) => { const n = Number(text || 0); return n === 0 ? null : n > 0 && n < 100 ? Math.round(n * 100) / 100 : undefined; };

export async function saveBanner(fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail('Please sign in again.');
  const title = str(fd, 'title'), description = str(fd, 'description'), each = fd.get('each') === '1';
  if (title.length < 3 || title.length > 80) return fail('The heading needs 3 to 80 characters.');
  if (description.length > 300) return fail('Please keep the description under 300 characters.');
  const percent = each ? null : percentOf(str(fd, 'percent'));
  if (percent === undefined) return fail('The discount must be less than 100 percent.');
  const discounts: Record<string, number> = {};
  if (each) for (const { id, name } of await db.select({ id: s.services.id, name: s.services.name }).from(s.services)) {
    const p = percentOf(str(fd, `d:${id}`));
    if (p === undefined) return fail(`The discount of “${name}” must be less than 100 percent.`);
    if (p) discounts[id] = p;
  }
  const values = { title, description, percent, each, discounts, updatedAt: new Date(), updatedBy: a.name };
  const [row] = await db.insert(s.banner).values({ id: 1, ...values }).onConflictDoUpdate({ target: s.banner.id, set: values }).returning({ active: s.banner.active });
  return done(row.active ? 'Saved. Clients see it now.' : 'Saved. Switch it on to show it to clients.');
}

export async function setBannerActive(active: boolean): Promise<Result> {
  if (!await currentAdmin()) return fail('Please sign in again.');
  const [row] = await db.update(s.banner).set({ active: active === true }).where(eq(s.banner.id, 1)).returning({ id: s.banner.id });
  if (!row) return fail('Please save the banner first.');
  return done(active ? 'The banner is on. Clients see it, and its discounts count.' : 'The banner is off. Prices are back to how you saved them.');
}
