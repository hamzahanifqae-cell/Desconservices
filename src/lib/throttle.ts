/* Slows down password guessing and form spam. Attempts are kept in the database, so a restart does not clear them. */
import { headers } from 'next/headers';
import { and, count, eq, gt, lt } from 'drizzle-orm';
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
export async function countAttempt(...keys: string[]) {
  await db.delete(s.attempts).where(lt(s.attempts.at, new Date(Date.now() - 864e5)));
  await db.insert(s.attempts).values(keys.map(key => ({ key })));
}
export async function clearAttempts(key: string) { await db.delete(s.attempts).where(eq(s.attempts.key, key)); }
