'use server';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { createSession, destroySession, findAccount } from '@/lib/auth';
import type { Role } from '@/lib/format';
import { clearAttempts, countAttempt, signInWait, thisBrowser, tooMany, visitorIp } from '@/lib/throttle';

/** `wait`: seconds until the next try. */
export type LoginState = { error?: string; email?: string; wait?: number };

const WRONG = 'Email or password is incorrect.';
const WAIT = 'Too many wrong tries.';
const NO_USER = bcrypt.hashSync('no such user', 10); // compared when the email is unknown, so the answer takes the same time

export async function login(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const role = String(fd.get('role')) as Role;
  const email = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  if (!['admin', 'client', 'employee'].includes(role)) return { error: 'Unknown portal.' };
  if (!email) return { error: 'Please enter your email address.' };

  // after 5 wrong tries one person has to wait 1 minute, after 5 more 5 minutes, and so on (see signInWait).
  // On top of that, in 15 minutes: 30 for the account as a whole, 60 for one address across all accounts.
  const ip = await visitorIp();
  const everyone = `login:${role}:${email}`;
  const mine = `${everyone}:${ip ?? await thisBrowser()}`, place = ip ? `login-ip:${ip}` : null;
  const wait = await signInWait(mine);
  if (wait) return { error: WAIT, email, wait };
  if (await tooMany(everyone, 30) || (place && await tooMany(place, 60))) {
    return { error: 'Too many wrong tries. Please wait 15 minutes and try again.', email };
  }
  const user = await findAccount(role, email);
  const ok = await bcrypt.compare(String(fd.get('password') ?? ''), user?.hash || NO_USER);
  if (!user?.hash || !ok) {
    await countAttempt(...[mine, everyone, place].filter((k): k is string => !!k));
    const pause = await signInWait(mine);
    if (pause) return { error: WAIT, email, wait: pause };
    return { error: WRONG, email }; // the same answer for an unknown email, so nobody can find out who has an account
  }
  await clearAttempts(mine);
  if (user.blocked) return { error: 'Your account has been blocked. Please contact Desconservices.', email }; // only after the right password, so nobody else can find this out
  await createSession(role, user.id);
  redirect(`/${role}`);
}

export async function logout(role: Role) {
  await destroySession(role);
  redirect(`/${role}/login`);
}
