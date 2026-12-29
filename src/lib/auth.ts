/* Server-side sign-in sessions. Each portal has its own cookie, so one browser can be signed in to all three. */
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { validId } from '@/lib/format';
import type { Role } from './format';

const COOKIE = (role: Role) => `ff_${role}`;
const DAYS: Record<Role, number> = { admin: 7, client: 30, employee: 30 }; // how long a sign-in lasts
const lasts = (role: Role) => new Date(Date.now() + DAYS[role] * 864e5);
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** The account behind a sign-in email (`email` in lower case). */
export async function findAccount(role: Role, email: string): Promise<{ id: string; name: string; hash: string | null; blocked?: boolean } | null> {
  if (role === 'admin') {
    const [a] = await db.select().from(s.admins).where(eq(sql`lower(${s.admins.email})`, email));
    return a ? { id: String(a.id), name: a.name, hash: a.passwordHash } : null;
  }
  if (role === 'client') {
    const [c] = await db.select().from(s.clients).where(eq(sql`lower(${s.clients.email})`, email));
    return c ? { id: c.id, name: c.contactName, hash: c.passwordHash, blocked: !!c.blockedAt } : null;
  }
  const [e] = await db.select().from(s.employees).where(eq(sql`lower(${s.employees.email})`, email));
  return e ? { id: e.id, name: e.name, hash: e.passwordHash } : null;
}

export async function createSession(role: Role, userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = lasts(role);
  await db.insert(s.sessions).values({ id: hash(token), role, userId, expiresAt });
  (await cookies()).set(COOKIE(role), token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', expires: expiresAt,
  });
}

export async function getSession(role: Role) {
  const token = (await cookies()).get(COOKIE(role))?.value;
  if (!token) return null;
  const [row] = await db.select().from(s.sessions)
    .where(and(eq(s.sessions.id, hash(token)), eq(s.sessions.role, role), gt(s.sessions.expiresAt, new Date()),
      lte(s.sessions.expiresAt, lasts(role)))); // a sign-in from when they lasted longer has to be done again
  return row ?? null;
}

export async function destroySession(role: Role) {
  const jar = await cookies();
  const token = jar.get(COOKIE(role))?.value;
  if (token) await db.delete(s.sessions).where(eq(s.sessions.id, hash(token)));
  jar.delete(COOKIE(role));
}

export async function currentAdmin() {
  const ses = await getSession('admin');
  const adminId = validId(ses?.userId);
  if (adminId === null) return null;
  const [a] = await db.select({ id: s.admins.id, name: s.admins.name, email: s.admins.email }).from(s.admins).where(eq(s.admins.id, adminId));
  return a ?? null;
}
export async function currentClient() {
  const ses = await getSession('client');
  if (!ses) return null;
  const [c] = await db.select().from(s.clients).where(eq(s.clients.id, ses.userId));
  if (!c || c.blockedAt || c.mustChangePassword) return null; // every client page, action and file asks here, so a block works at once, and nothing opens with an emailed password
  const plants = await db.select().from(s.plants).where(eq(s.plants.clientId, c.id));
  return { ...c, plants };
}
/** A client who signed in with the password from the email and has not chosen their own yet. */
export async function clientToChange() {
  const ses = await getSession('client');
  if (!ses) return null;
  const [c] = await db.select().from(s.clients).where(and(eq(s.clients.id, ses.userId), eq(s.clients.mustChangePassword, true)));
  return c && !c.blockedAt ? c : null;
}
export async function currentEmployee() {
  const ses = await getSession('employee');
  if (!ses) return null;
  const [e] = await db.select().from(s.employees).where(eq(s.employees.id, ses.userId));
  if (!e) return null;
  const certs = await db.select().from(s.certificates).where(eq(s.certificates.employeeId, e.id));
  return { ...e, certs };
}

export async function requireAdmin() { const a = await currentAdmin(); if (!a) redirect('/admin/login'); return a; }
export async function requireClient() { const c = await currentClient(); if (!c) redirect(await clientToChange() ? '/client/new-password' : '/client/login'); return c; }
export async function requireEmployee() { const e = await currentEmployee(); if (!e) redirect('/employee/login'); return e; }
