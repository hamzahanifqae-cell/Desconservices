'use server';
/* "Forgot password?": a code by email, then a new password. Clients are told when an email has no account; admins and employees are not, so a stranger cannot find out who works here. */
import { after } from 'next/server';
import { and, eq, gt, isNull, like, lt, or, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { findAccount } from '@/lib/auth';
import { newOtp } from '@/lib/crypto-secret';
import { resetCodeEmail } from '@/lib/email-templates';
import type { Role } from '@/lib/format';
import { adminInbox, mailConfigured, sendMail } from '@/lib/mail';
import { countAttempt, tooMany, visitorIp } from '@/lib/throttle';
import { checkNewPassword, noInbox } from '@/lib/validate';

export type ResetResult = { ok?: boolean; error?: string };

const MINUTES = 10, TRIES = 5;
const WRONG = 'The code is wrong or has expired. Check it, or ask for a new one.';
const NO_CODE = bcrypt.hashSync('no such code', 8); // compared when there is no code, so the answer takes the same time
const isRole = (r: unknown): r is Role => r === 'admin' || r === 'client' || r === 'employee';
const clean = (email: unknown) => String(email ?? '').trim().toLowerCase().slice(0, 200);

export async function sendResetCode(role: Role, emailTyped: string): Promise<ResetResult> {
  const email = clean(emailTyped);
  if (!isRole(role)) return { error: 'Unknown portal.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Please enter your email address.' };
  if (role !== 'admin' && noInbox(email)) return { error: 'This address cannot receive emails. Please ask the office to set a new password for you.' };
  if (!mailConfigured() && process.env.NODE_ENV === 'production') return { error: 'The code could not be sent. Please contact Desconservices.' };

  // counted for unknown emails too: it hides who works here, and stops anyone from trying out long lists of client emails
  const ip = await visitorIp();
  const mine = `reset:${role}:${email}`, place = ip ? `reset-ip:${ip}` : null;
  if (await tooMany(mine, 5, 60) || await tooMany(mine, 10, 1440) || (place && await tooMany(place, 20, 60))) return { error: 'Too many codes were asked for. Please try again later, or contact Desconservices.' };
  await countAttempt(...[mine, place].filter((k): k is string => !!k));

  const user = await findAccount(role, email);
  if (role === 'client' && !user) return { error: 'No client account exists with this email. Check the spelling, or go back to sign in and choose "Request client access".' };
  if (role === 'client' && !user?.hash) return { error: 'Your account has no password yet. Please contact Desconservices.' };
  const code = newOtp(), codeHash = await bcrypt.hash(code, 8);
  if (user?.hash) {
    const row = { codeHash, tries: 0, expiresAt: new Date(Date.now() + MINUTES * 6e4) };
    await db.insert(s.passwordResets).values({ role, userId: user.id, ...row }).onConflictDoUpdate({ target: [s.passwordResets.role, s.passwordResets.userId], set: row });
    const mail = resetCodeEmail({ name: user.name, account: email, code });
    // an admin whose sign-in address is made up gets the code in the office inbox
    after(() => sendMail({ to: role === 'admin' && noInbox(email) ? adminInbox() : email, subject: 'Your Desconservices password reset code', ...mail }));
  }
  return { ok: true };
}

export async function resetPassword(role: Role, emailTyped: string, fd: FormData): Promise<ResetResult> {
  const email = clean(emailTyped);
  if (!isRole(role)) return { error: 'Unknown portal.' };
  const pw = checkNewPassword(fd); // first, so a typing mistake here does not use up a try
  if ('error' in pw) return pw;

  const ip = await visitorIp(), place = ip ? `reset-try:${ip}` : null;
  if (place && await tooMany(place, 40, 60)) return { error: 'Too many wrong codes. Please try again later.' };

  const user = await findAccount(role, email);
  const mine = and(eq(s.passwordResets.role, role), eq(s.passwordResets.userId, user?.id ?? ''));
  // the try is counted before the code is compared, so guesses sent at the same moment cannot get past the limit
  const [row] = await db.update(s.passwordResets).set({ tries: sql`${s.passwordResets.tries} + 1` })
    .where(and(mine, lt(s.passwordResets.tries, TRIES), gt(s.passwordResets.expiresAt, new Date()))).returning({ codeHash: s.passwordResets.codeHash });
  const match = await bcrypt.compare(String(fd.get('code') ?? '').trim(), row?.codeHash ?? NO_CODE);
  if (!user || !row || !match) {
    if (place) await countAttempt(place);
    return { error: WRONG };
  }

  const passwordHash = await bcrypt.hash(pw.password, 10);
  const saved = await db.transaction(async tx => {
    const used = await tx.delete(s.passwordResets).where(and(mine, eq(s.passwordResets.codeHash, row.codeHash))).returning({ id: s.passwordResets.userId });
    if (!used.length) return false; // the same code was just used in another tab
    if (role === 'admin') await tx.update(s.admins).set({ passwordHash }).where(eq(s.admins.id, Number(user.id)));
    else if (role === 'employee') await tx.update(s.employees).set({ passwordHash }).where(eq(s.employees.id, user.id));
    else {
      await tx.update(s.clients).set({ passwordHash, mustChangePassword: false }).where(eq(s.clients.id, user.id));
      // an unopened "See your password" link would show the old password
      await tx.update(s.credentialClaims).set({ passwordEnc: '', expiresAt: new Date() }).where(and(eq(s.credentialClaims.clientId, user.id), isNull(s.credentialClaims.revealedAt)));
    }
    await tx.delete(s.sessions).where(and(eq(s.sessions.role, role), eq(s.sessions.userId, user.id)));
    // wrong sign-in tries no longer count
    const tries = `login:${role}:${email}`;
    await tx.delete(s.attempts).where(or(eq(s.attempts.key, tries), like(s.attempts.key, `${tries.replace(/[\\%_]/g, '\\$&')}:%`)));
    return true;
  });
  return saved ? { ok: true } : { error: WRONG };
}
