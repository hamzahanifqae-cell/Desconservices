/* Slows down password guessing and form spam. Attempts are kept in the database, so a restart does not clear them. */
import { headers } from 'next/headers';
import { and, count, eq, gt, lt } from 'drizzle-orm';
import { db, schema as s } from '@/db';

/** The visitor's address as added by the web server in front of the app (the last entry; earlier ones can be faked). */
export async function visitorIp() {
  return (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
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
