'use server';
import { redirect } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { createSession, destroySession } from '@/lib/auth';
import type { Role } from '@/lib/format';

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const role = String(fd.get('role')) as Role;
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  if (!email) return { error: 'Please enter your email address.' };

  if (role === 'admin') {
    const password = String(fd.get('password') ?? '');
    const [a] = await db.select().from(s.admins).where(eq(sql`lower(${s.admins.email})`, email));
    const ok = a ? await bcrypt.compare(password, a.passwordHash) : false;
    if (!a || !ok) return { error: 'Email or password is incorrect.', email };
    await createSession('admin', String(a.id));
    redirect('/admin');
  }
  if (role === 'client') {
    const password = String(fd.get('password') ?? '');
    const [c] = await db.select().from(s.clients).where(eq(sql`lower(${s.clients.email})`, email));
    if (!c) return { error: 'No client account found with this email.', email };
    if (!c.passwordHash) return { error: 'This account has no password yet. Contact Desconservices.', email };
    const ok = await bcrypt.compare(password, c.passwordHash);
    if (!ok) return { error: 'Email or password is incorrect.', email };
    await createSession('client', c.id);
    redirect('/client');
  }
  if (role === 'employee') {
    const password = String(fd.get('password') ?? '');
    const [e] = await db.select().from(s.employees).where(eq(sql`lower(${s.employees.email})`, email));
    const ok = e?.passwordHash ? await bcrypt.compare(password, e.passwordHash) : false;
    if (!e || !ok) return { error: 'Email or password is incorrect.', email };
    await createSession('employee', e.id);
    redirect('/employee');
  }
  return { error: 'Unknown portal.' };
}

export async function logout(role: Role) {
  await destroySession(role);
  redirect(`/${role}/login`);
}
