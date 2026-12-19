/* Write-side helpers shared by Server Actions. */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { db, schema as s } from '@/db';

export async function notify(to: string, text: string, link: string) {
  await db.insert(s.notifications).values({ to, text, link });
}

export async function setStatus(requestId: number, status: string, by: string, note = '') {
  await db.update(s.requests).set({ status }).where(eq(s.requests.id, requestId));
  await db.insert(s.events).values({ requestId, status, by, note });
}

/** Marks assigned employees available again when they have no other active job. */
export async function freeEmployees(requestId: number) {
  const team = await db.select({ id: s.assignments.employeeId }).from(s.assignments).where(eq(s.assignments.requestId, requestId));
  for (const { id } of team) {
    const busy = await db.select({ id: s.requests.id }).from(s.assignments)
      .innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id))
      .where(and(eq(s.assignments.employeeId, id), ne(s.requests.id, requestId), eq(s.assignments.accepted, true), inArray(s.requests.status, ['accepted', 'on_way', 'in_progress', 'on_hold'])));
    if (!busy.length) await db.update(s.employees).set({ status: 'available' }).where(and(eq(s.employees.id, id), eq(s.employees.status, 'on_job')));
  }
}

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || 'uploads');
const MAX_FILE = 10 * 1024 * 1024;

/** Saves uploaded files to disk and records them against the request. */
export async function saveFiles(requestId: number, kind: 'request' | 'report', files: File[]) {
  const real = files.filter(f => f && typeof f === 'object' && f.size > 0);
  if (!real.length) return;
  await mkdir(UPLOAD_DIR, { recursive: true });
  for (const f of real) {
    if (f.size > MAX_FILE) throw new Error(`${f.name} is larger than 10 MB`);
    const ext = path.extname(f.name).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 8);
    const storedName = `${requestId}-${randomBytes(8).toString('hex')}${ext}`;
    await writeFile(path.join(UPLOAD_DIR, storedName), Buffer.from(await f.arrayBuffer()));
    await db.insert(s.attachments).values({ requestId, kind, filename: f.name.slice(0, 200), mime: f.type || 'application/octet-stream', size: f.size, storedName });
  }
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
