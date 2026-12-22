'use server';
import { redirect } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { createSession, destroySession } from '@/lib/auth';
import type { Role } from '@/lib/format';
import { clearAttempts, countAttempt, tooMany, visitorIp } from '@/lib/throttle';

export type LoginState = { error?: string; email?: string };

const WRONG = 'Email or password is incorrect.';
const NO_USER = bcrypt.hashSync('no such user', 10); // compared when the email is unknown, so the answer takes the same time

async function account(role: Role, email: string): Promise<{ id: string; hash: string | null } | null> {
  if (role === 'admin') {
    const [a] = await db.select().from(s.admins).where(eq(sql`lower(${s.admins.email})`, email));
    return a ? { id: String(a.id), hash: a.passwordHash } : null;
  }
  if (role === 'client') {
    const [c] = await db.select().from(s.clients).where(eq(sql`lower(${s.clients.email})`, email));
    return c ? { id: c.id, hash: c.passwordHash } : null;
  }
  const [e] = await db.select().from(s.employees).where(eq(sql`lower(${s.employees.email})`, email));
  return e ? { id: e.id, hash: e.passwordHash } : null;
}

export async function login(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const role = String(fd.get('role')) as Role;
  const email = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  if (!['admin', 'client', 'employee'].includes(role)) return { error: 'Unknown portal.' };
  if (!email) return { error: 'Please enter your email address.' };

  // one person from one place gets 6 tries; the account as a whole 30; one address 60 across all accounts.
  // When the address is unknown only the account-wide limit applies (otherwise 6 tries by anyone would lock everyone out).
  const ip = await visitorIp();
  const everyone = `login:${role}:${email}`;
  const mine = ip ? `${everyone}:${ip}` : null, place = ip ? `login-ip:${ip}` : null;
  if ((mine && await tooMany(mine, 6)) || await tooMany(everyone, 30) || (place && await tooMany(place, 60))) {
    return { error: 'Too many wrong tries. Please wait 15 minutes and try again.', email };
  }
  const user = await account(role, email);
  const ok = await bcrypt.compare(String(fd.get('password') ?? ''), user?.hash || NO_USER);
  if (!user?.hash || !ok) {
    await countAttempt(...[mine, everyone, place].filter((k): k is string => !!k));
    return { error: WRONG, email }; // the same answer for an unknown email, so nobody can find out who has an account
  }
  if (mine) await clearAttempts(mine);
  await createSession(role, user.id);
  redirect(`/${role}`);
}

export async function logout(role: Role) {
  await destroySession(role);
  redirect(`/${role}/login`);
}
