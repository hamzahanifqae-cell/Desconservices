/* Slows down password guessing and form spam. Attempts are kept in the database, so a restart does not clear them. */
import { randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { and, asc, count, eq, gt, lt } from 'drizzle-orm';
import { db, schema as s } from '@/db';

/** The visitor's address as added by the web server in front of the app (the last entry; earlier ones can be faked).
 *  null when it is unknown or only says "this machine" (some hosts do not pass it on): every visitor would then look
 *  like the same person, so callers must not apply per-person limits, or one stranger could lock everybody out. */
export async function visitorIp(): Promise<string | null> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? '';
  return !ip || /^(127\.|::1$|::ffff:127\.|localhost$|unknown$)/i.test(ip) ? null : ip;
}

/** True when `key` was used `max` times or more in the last `minutes`. */
export async function tooMany(key: string, max: number, minutes = 15) {
  const [{ n }] = await db.select({ n: count() }).from(s.attempts).where(and(eq(s.attempts.key, key), gt(s.attempts.at, new Date(Date.now() - minutes * 6e4))));
  return n >= max;
}

const TRIES = 5, WAITS = [1, 5, 15, 30, 60]; // minutes to wait after the 5th, 10th, 15th… wrong password; the last one repeats
/** Seconds until `key` may try a password again, 0 when it may now. Counts the wrong ones of the last day; a right one clears them. */
export async function signInWait(key: string) {
  const wrong = await db.select({ at: s.attempts.at }).from(s.attempts).where(and(eq(s.attempts.key, key), gt(s.attempts.at, new Date(Date.now() - 864e5)))).orderBy(asc(s.attempts.at), asc(s.attempts.id));
  const rounds = Math.floor(wrong.length / TRIES);
  if (!rounds) return 0;
  const until = wrong[rounds * TRIES - 1].at.getTime() + WAITS[Math.min(rounds, WAITS.length) - 1] * 6e4;
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}
/** Stands in for an unknown address in the sign-in limit, so that one person's wrong tries do not lock out everybody else. */
export async function thisBrowser() {
  const jar = await cookies(), known = jar.get('ff_browser')?.value;
  if (known && /^[\w-]{22}$/.test(known)) return known;
  const id = randomBytes(16).toString('base64url');
  jar.set('ff_browser', id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 * 86400 });
  return id;
}

export async function countAttempt(...keys: string[]) {
  await db.delete(s.attempts).where(lt(s.attempts.at, new Date(Date.now() - 864e5)));
  await db.insert(s.attempts).values(keys.map(key => ({ key })));
}
export async function clearAttempts(key: string) { await db.delete(s.attempts).where(eq(s.attempts.key, key)); }
