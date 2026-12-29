'use server';
/* Managing the service catalogue. Office only: every action re-checks the signed-in admin. */
import { revalidatePath } from 'next/cache';
import { and, asc, count, eq, inArray, not, sql } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { CATEGORY_COLORS, CATEGORY_ICONS, CORE_SERVICES, DURATIONS } from '@/lib/catalog';
import { clash, isChoice, MAX_PRICE, promoFor } from '@/lib/format';
import { dropImage, notify, readPhoto, storeImage, str } from '@/lib/mutate';
import type { Result } from './portal';

const done = (r: Result): Result => { revalidatePath('/', 'layout'); return { ok: true, ...r }; };
const fail = (error: string): Result => ({ error });
const SIGN_IN = 'Please sign in again.';
const newId = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item'}-${Date.now().toString(36)}`;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const services = (n: number) => `${n} ${n === 1 ? 'service' : 'services'}`;

/** The picture chosen in the form: a new file name, '' when removed, undefined when unchanged. */
async function pictureFrom(fd: FormData): Promise<{ image?: string } | { error: string }> {
  const photo = await readPhoto(fd);
  if (photo && 'error' in photo) return photo;
  if (photo) return { image: await storeImage('catalog', photo) };
  return fd.get('removePhoto') === '1' ? { image: '' } : {};
}

/* ---------- categories ---------- */
export async function saveCategory(id: string | null, fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  const name = str(fd, 'name'), description = str(fd, 'desc'), icon = str(fd, 'icon'), color = str(fd, 'color');
  if (name.length < 2 || name.length > 60) return fail('The name needs 2 to 60 characters.');
  if (description.length > 160) return fail('Please keep the description under 160 characters.');
  if (!CATEGORY_ICONS.includes(icon) || !CATEGORY_COLORS.includes(color)) return fail('Choose an icon and a colour.');
  const all = await db.select().from(s.categories).orderBy(asc(s.categories.sort), asc(s.categories.name));
  const old = all.find(c => c.id === id);
  if (id && !old) return fail('This category no longer exists.');
  if (all.some(c => c.id !== id && same(c.name, name))) return fail(`There is already a category called “${name}”.`);
  const picture = await pictureFrom(fd);
  if ('error' in picture) return fail(picture.error);

  const catId = id ?? newId(name);
  const values = { name, description, icon, color, ...picture, updatedAt: new Date(), updatedBy: a.name };
  const order = all.filter(c => c.id !== catId).map(c => c.id);
  const after = order.indexOf(str(fd, 'after')); // -1 puts it first
  order.splice(after + 1, 0, catId);
  const chosen = new Set(fd.getAll('team').map(String));
  const staff = await db.select({ id: s.employees.id, skills: s.employees.skills }).from(s.employees);
  const added = staff.filter(e => chosen.has(e.id) && !e.skills.includes(catId)).map(e => e.id);
  const removed = staff.filter(e => !chosen.has(e.id) && e.skills.includes(catId)).map(e => e.id);

  await db.transaction(async tx => {
    if (old) await tx.update(s.categories).set(values).where(eq(s.categories.id, catId));
    else await tx.insert(s.categories).values({ id: catId, ...values });
    for (const [i, c] of order.entries()) await tx.update(s.categories).set({ sort: i }).where(eq(s.categories.id, c));
    if (added.length) await tx.update(s.employees).set({ skills: sql`array_append(${s.employees.skills}, ${catId})` }).where(inArray(s.employees.id, added));
    if (removed.length) await tx.update(s.employees).set({ skills: sql`array_remove(${s.employees.skills}, ${catId})` }).where(inArray(s.employees.id, removed));
  });
  if (picture.image !== undefined) await dropImage(old?.image);
  for (const e of added) await notify(`emp:${e}`, `${name} was added to your skills. You can now be assigned these jobs.`, '/employee/profile');
  return done({ id: catId, message: old ? `“${name}” saved` : `“${name}” added. Now add its first service.` });
}

/** Switching a category off hides all its services from clients. Their own switches stay as they are, so switching it on restores them. */
export async function setCategoryActive(id: string, active: boolean): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  const [c] = await db.update(s.categories).set({ active, updatedAt: new Date(), updatedBy: a.name }).where(eq(s.categories.id, id)).returning({ name: s.categories.name });
  if (!c) return fail('This category no longer exists.');
  const [{ n }] = await db.select({ n: count() }).from(s.services).where(and(eq(s.services.categoryId, id), eq(s.services.active, true)));
  return done({ message: active ? `“${c.name}” is on. Clients can see ${services(n)}.` : `“${c.name}” is off. ${services(n)} hidden from clients.` });
}

export async function deleteCategory(id: string): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  const [c] = await db.select().from(s.categories).where(eq(s.categories.id, id));
  if (!c) return fail('This category no longer exists.');
  const [[sv], [rq]] = await Promise.all([
    db.select({ n: count() }).from(s.services).where(eq(s.services.categoryId, id)),
    db.select({ n: count() }).from(s.requests).where(eq(s.requests.categoryId, id)),
  ]);
  if (sv.n || rq.n) return fail('This category is in use, so it cannot be deleted. Switch it off instead.');
  await db.transaction(async tx => {
    await tx.update(s.employees).set({ skills: sql`array_remove(${s.employees.skills}, ${id})` }).where(sql`${id} = any(${s.employees.skills})`);
    await tx.delete(s.categories).where(eq(s.categories.id, id));
  });
  await dropImage(c.image);
  return done({ message: `“${c.name}” deleted` });
}

/* ---------- services ---------- */
export async function saveService(id: string | null, fd: FormData): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  const name = str(fd, 'name'), description = str(fd, 'desc'), categoryId = str(fd, 'cat'), prepare = str(fd, 'prepare'), duration = str(fd, 'duration');
  const includes = str(fd, 'includes').split('\n').map(l => l.replace(/^[\s•*-]+/, '').trim()).filter(Boolean);
  const team = Number(fd.get('team') || 1), price = str(fd, 'price') ? Number(str(fd, 'price')) : null, off = Number(str(fd, 'discount')) || null;
  if (name.length < 2 || name.length > 80) return fail('The name needs 2 to 80 characters.');
  if (description.length < 5 || description.length > 300) return fail('The description needs 5 to 300 characters.');
  if (includes.length > 12 || includes.some(l => l.length > 140)) return fail('“What’s included” can have up to 12 lines of 140 characters.');
  if (prepare.length > 400) return fail('Please keep “What the client should have ready” under 400 characters.');
  if (duration && !DURATIONS.includes(duration)) return fail('Choose a usual duration from the list.');
  if (!Number.isInteger(team) || team < 1 || team > 200) return fail('The team size must be between 1 and 200.');
  if (price !== null && (!Number.isInteger(price) || price < 1 || price > MAX_PRICE)) return fail('Please enter the price in whole rupees, or leave it empty.');
  if (off !== null && price === null) return fail('Please enter a price first. A discount needs a price.');
  if (off !== null && !(off > 0 && off < 100)) return fail('The discount must be more than 0 and less than 100 percent.');
  const discount = off === null ? null : Math.round(off * 100) / 100;
  const [cat] = await db.select().from(s.categories).where(eq(s.categories.id, categoryId));
  if (!cat) return fail('Choose a category.');
  const [old] = id ? await db.select().from(s.services).where(eq(s.services.id, id)) : [];
  if (id && !old) return fail('This service no longer exists.');
  const others = await db.select({ name: s.services.name }).from(s.services).where(and(eq(s.services.categoryId, categoryId), id ? not(eq(s.services.id, id)) : undefined));
  if (others.some(o => same(o.name, name))) return fail(`${cat.name} already has a service called “${name}”.`);
  const sid = old?.id ?? newId(name);
  // the banner may give this service another discount: the office chooses which one counts
  const [promo] = await db.select().from(s.banner), given = promoFor(promo ?? null, sid), answer = fd.get('answer');
  const open = clash(discount, given) && (discount !== (old?.discount ?? null) || !promo.choices[sid]);
  if (open && !isChoice(answer)) return { ask: {
    title: `The banner already gives ${given}% off`, text: `You entered ${discount}% for “${name}”. Which discount should clients get?`,
    options: [{ value: 'banner', label: `Keep the previous ${given}%` }, { value: 'own', label: `Use the new ${discount}%` }],
  } };
  const picture = await pictureFrom(fd);
  if ('error' in picture) return fail(picture.error);

  const values = { name, description, categoryId, includes, prepare, duration, team, price, discount, ...picture, updatedAt: new Date(), updatedBy: a.name };
  if (old) await db.update(s.services).set(values).where(eq(s.services.id, old.id));
  else await db.insert(s.services).values({ id: sid, sort: 99, ...values });
  if (open && isChoice(answer)) await db.update(s.banner).set({ choices: sql`${s.banner.choices} || jsonb_build_object(${sid}::text, ${answer}::text)` });
  if (picture.image !== undefined) await dropImage(old?.image);
  return done({ message: old ? `“${name}” saved` : `“${name}” added to ${cat.name}${cat.active ? '' : '. It will show once the category is on'}` });
}

export async function setServiceActive(id: string, active: boolean): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  const [sv] = await db.update(s.services).set({ active, updatedAt: new Date(), updatedBy: a.name }).where(eq(s.services.id, id)).returning({ name: s.services.name, categoryId: s.services.categoryId });
  if (!sv) return fail('This service no longer exists.');
  const [cat] = await db.select().from(s.categories).where(eq(s.categories.id, sv.categoryId));
  return done({ message: !active ? `“${sv.name}” is hidden from clients` : cat.active ? `Clients can see “${sv.name}”` : `“${sv.name}” will show once ${cat.name} is switched on` });
}

export async function deleteService(id: string): Promise<Result> {
  const a = await currentAdmin(); if (!a) return fail(SIGN_IN);
  if (CORE_SERVICES[id]) return fail(`This service is used by ${CORE_SERVICES[id]}. Switch it off instead.`);
  const [rq] = await db.select({ n: count() }).from(s.requests).where(eq(s.requests.serviceId, id));
  if (rq.n) return fail('Clients have requested this service, so it cannot be deleted. Switch it off instead.');
  const [sv] = await db.delete(s.services).where(eq(s.services.id, id)).returning({ name: s.services.name, image: s.services.image });
  if (!sv) return fail('This service no longer exists.');
  await dropImage(sv.image);
  return done({ message: `“${sv.name}” deleted` });
}
