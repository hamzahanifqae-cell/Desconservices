/* Write-side helpers shared by Server Actions. */
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { filesError } from '@/lib/validate';
import { BUSY, code, QUEUE, queueOrder } from '@/lib/format';

export async function notify(to: string, text: string, link: string) {
  await db.insert(s.notifications).values({ to, text, link });
}

export async function setStatus(requestId: number, status: string, by: string, note = '') {
  await db.update(s.requests).set({ status }).where(eq(s.requests.id, requestId));
  await db.insert(s.events).values({ requestId, status, by, note });
}

/** Starts every waiting job whose whole team is free, and sets who is available and who is on a job. Call it after anything that assigns or frees people.
    `fresh`: the request being assigned right now, whose team is told by the caller. Returns the requests that left the queue. */
export async function runQueue(fresh?: number) {
  const started = await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(727001)`); // one at a time, so nobody gets two jobs at once
    const rows = await tx.select({ id: s.requests.id, status: s.requests.status, urgency: s.requests.urgency, at: s.assignments.assignedAt, emp: s.employees.id, empStatus: s.employees.status })
      .from(s.assignments).innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id)).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id))
      .where(inArray(s.requests.status, ['assigned', ...BUSY]));
    const busy = new Set(rows.filter(r => r.status !== 'assigned').map(r => r.emp));
    const away = new Set(rows.filter(r => r.empStatus === 'leave').map(r => r.emp));
    const waiting = new Map<number, { id: number; urgency: string; since: number; team: string[] }>();
    for (const r of rows.filter(r => r.status === 'assigned')) {
      const w = waiting.get(r.id) ?? { id: r.id, urgency: r.urgency, since: +r.at, team: [] };
      w.since = Math.min(w.since, +r.at); w.team.push(r.emp);
      waiting.set(r.id, w);
    }
    const out: { id: number; team: string[] }[] = [];
    for (const w of [...waiting.values()].sort(queueOrder)) {
      if (w.team.some(e => busy.has(e) || away.has(e))) continue;
      const [row] = await tx.update(s.requests).set({ status: 'accepted' }).where(and(eq(s.requests.id, w.id), eq(s.requests.status, 'assigned'))).returning({ id: s.requests.id });
      if (!row) continue; // cancelled in the meantime
      await tx.update(s.assignments).set({ accepted: true }).where(eq(s.assignments.requestId, w.id));
      if (w.id !== fresh) await tx.insert(s.events).values({ requestId: w.id, status: 'accepted', by: QUEUE, note: 'Next in the queue' });
      w.team.forEach(e => busy.add(e));
      out.push(w);
    }
    const ids = [...busy];
    if (ids.length) await tx.update(s.employees).set({ status: 'on_job' }).where(and(inArray(s.employees.id, ids), eq(s.employees.status, 'available')));
    await tx.update(s.employees).set({ status: 'available' }).where(and(eq(s.employees.status, 'on_job'), ids.length ? notInArray(s.employees.id, ids) : undefined));
    return out;
  });
  for (const w of started) if (w.id !== fresh) for (const e of w.team) await notify(`emp:${e}`, `Your next job is ready to start: ${code(w.id)}`, `/employee/jobs/${w.id}`);
  return started.map(w => w.id);
}

const isFile = (f: FormDataEntryValue | null): f is File => !!f && typeof f === 'object' && f.size > 0;

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || 'uploads');

const realFiles = (files: FormDataEntryValue[]) => files.filter(isFile);
/** Says what is wrong with the files someone wants to send, or null. Call it before saving anything else. */
export function fileProblem(entries: FormDataEntryValue[]): string | null {
  return filesError(realFiles(entries)) || null;
}

/** Saves uploaded files to disk and records them against the request. */
export async function saveFiles(requestId: number, kind: 'request' | 'report', files: FormDataEntryValue[]) {
  const real = realFiles(files);
  if (!real.length) return;
  const problem = fileProblem(files);
  if (problem) throw new Error(problem);
  await mkdir(UPLOAD_DIR, { recursive: true });
  for (const f of real) {
    const ext = path.extname(f.name).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 8);
    const storedName = `${requestId}-${randomBytes(8).toString('hex')}${ext}`;
    await writeFile(path.join(UPLOAD_DIR, storedName), Buffer.from(await f.arrayBuffer()));
    await db.insert(s.attachments).values({ requestId, kind, filename: f.name.slice(0, 200), mime: f.type || 'application/octet-stream', size: f.size, storedName });
  }
}

const MAX_PHOTO = 2 * 1024 * 1024;
/** The picture's real type, read from its first bytes (the name and type sent by a browser can be faked). */
function imageExt(b: Buffer) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return '.webp';
  return null;
}

/** Reads the form's "photo" field. The browser has already cropped it to a small square. */
export async function readPhoto(fd: FormData): Promise<{ data: Buffer; ext: string } | { error: string } | null> {
  const f = fd.get('photo');
  if (!isFile(f)) return null;
  if (f.size > MAX_PHOTO) return { error: 'The photo is larger than 2 MB.' };
  const data = Buffer.from(await f.arrayBuffer());
  const ext = imageExt(data);
  return ext ? { data, ext } : { error: 'Please choose a JPG, PNG or WebP picture.' };
}

/** Writes a picture under a random name and returns that name. */
export async function storeImage(prefix: 'employee' | 'client' | 'catalog', photo: { data: Buffer; ext: string }) {
  const name = `${prefix}-${randomBytes(12).toString('hex')}${photo.ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), photo.data);
  return name;
}
export async function dropImage(name: string | null | undefined) {
  if (name) await unlink(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(name))).catch(() => {}); // already gone is fine
}

/** Sets (or, with null, removes) an employee's picture and deletes the old file. */
export async function setPhoto(employeeId: string, photo: { data: Buffer; ext: string } | null) {
  const [old] = await db.select({ photo: s.employees.photo }).from(s.employees).where(eq(s.employees.id, employeeId));
  if (!old) return false;
  const name = photo ? await storeImage('employee', photo) : null;
  await db.update(s.employees).set({ photo: name }).where(eq(s.employees.id, employeeId));
  await dropImage(old.photo);
  return true;
}

/** The same for a client's picture. */
export async function setClientPhoto(clientId: string, photo: { data: Buffer; ext: string } | null) {
  const [old] = await db.select({ photo: s.clients.photo }).from(s.clients).where(eq(s.clients.id, clientId));
  if (!old) return false;
  const name = photo ? await storeImage('client', photo) : null;
  await db.update(s.clients).set({ photo: name }).where(eq(s.clients.id, clientId));
  await dropImage(old.photo);
  return true;
}

const PHOTO_TYPE: Record<string, string> = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
/** Sends a stored picture to the browser. The caller has already checked that this person may see it. */
export async function photoResponse(name: string | null | undefined) {
  const data = name ? await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(name))).catch(() => null) : null;
  if (!data) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(data), { headers: {
    'Content-Type': PHOTO_TYPE[path.extname(name!)] ?? 'application/octet-stream',
    'Content-Disposition': 'inline',
    'Cache-Control': 'private, max-age=86400', // the address changes with every new picture
    'X-Content-Type-Options': 'nosniff',
  } });
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
