'use server';
/* The offer banner on the client's front page, with its discounts. Office only: every action re-checks the signed-in admin. */
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { clash, isChoice, promoFor, type Choice, type Promo } from '@/lib/format';
import { str } from '@/lib/mutate';
import type { Ask, Result } from './portal';

const done = (message: string): Result => { revalidatePath('/', 'layout'); return { ok: true, message }; };
const fail = (error: string): Result => ({ error });
/** A discount from the form: null when empty or 0, undefined when it is not allowed. */
const percentOf = (text: string) => { const n = Number(text || 0); return n === 0 ? null : n > 0 && n < 100 ? Math.round(n * 100) / 100 : undefined; };

type Clash = { id: string; name: string; own: number; promo: number };
/** Services with their own discount that the switched-on banner would give a different one. */
const clashesOf = (b: NonNullable<Promo>, all: { id: string; name: string; discount: number | null }[]) => all.flatMap(({ id, name, discount: own }): Clash[] => {
  const promo = promoFor({ ...b, active: true }, id);
  return own && promo && clash(own, promo) ? [{ id, name, own, promo }] : [];
});
const question = (list: Clash[]): Ask => {
  const one = list.length === 1, same = (k: 'own' | 'promo') => (list.every(c => c[k] === list[0][k]) ? ` ${list[0][k]}%` : '');
  return {
    title: one ? '1 service already has a discount' : `${list.length} services already have a discount`,
    text: `Which discount should clients get on ${one ? 'it' : 'these services'}?`,
    lines: list.map(c => ({ name: c.name, note: `Catalog ${c.own}%, banner ${c.promo}%` })),
    options: [{ value: 'own', label: same('own') ? `Keep the previous${same('own')}` : 'Keep the previous discounts' }, { value: 'banner', label: same('promo') ? `Use the new${same('promo')}` : 'Use the new discounts' }],
  };
};
const chosen = (old: Record<string, Choice>, list: Clash[], v: Choice) => ({ ...old, ...Object.fromEntries(list.map(c => [c.id, v])) });
const loadServices = () => db.select({ id: s.services.id, name: s.services.name, discount: s.services.discount }).from(s.services).orderBy(s.services.name);

export async function saveBanner(fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail('Please sign in again.');
  const title = str(fd, 'title'), description = str(fd, 'description'), each = fd.get('each') === '1';
  if (title.length < 3 || title.length > 80) return fail('The heading needs 3 to 80 characters.');
  if (description.length > 300) return fail('Please keep the description under 300 characters.');
  const percent = each ? null : percentOf(str(fd, 'percent'));
  if (percent === undefined) return fail('The discount must be less than 100 percent.');
  const discounts: Record<string, number> = {};
  const all = await loadServices();
  if (each) for (const { id, name } of all) {
    const p = percentOf(str(fd, `d:${id}`));
    if (p === undefined) return fail(`The discount of “${name}” must be less than 100 percent.`);
    if (p) discounts[id] = p;
  }
  const [old] = await db.select().from(s.banner);
  let choices = old?.choices ?? {};
  if (old?.active) { // while it is off, the question comes when it is switched on
    const list = clashesOf({ ...old, percent, each, discounts }, all).filter(c => !choices[c.id] || promoFor(old, c.id) !== c.promo), answer = fd.get('answer');
    if (list.length && !isChoice(answer)) return { ask: question(list) };
    if (isChoice(answer)) choices = chosen(choices, list, answer);
  }
  const values = { title, description, percent, each, discounts, choices, updatedAt: new Date(), updatedBy: a.name };
  const [row] = await db.insert(s.banner).values({ id: 1, ...values }).onConflictDoUpdate({ target: s.banner.id, set: values }).returning({ active: s.banner.active });
  return done(row.active ? 'Saved. Clients see it now.' : 'Saved. Switch it on to show it to clients.');
}

export async function setBannerActive(active: boolean, answer?: string): Promise<Result> {
  if (!await currentAdmin()) return fail('Please sign in again.');
  const [old] = await db.select().from(s.banner);
  if (!old) return fail('Please save the banner first.');
  let choices = old.choices;
  if (active === true) {
    const list = clashesOf(old, await loadServices());
    if (list.length && !isChoice(answer)) return { ask: question(list) };
    if (isChoice(answer)) choices = chosen(choices, list, answer);
  }
  await db.update(s.banner).set({ active: active === true, choices }).where(eq(s.banner.id, 1));
  return done(active ? 'The banner is on. Clients see it, and its discounts count.' : 'The banner is off. Prices are back to how you saved them.');
}
