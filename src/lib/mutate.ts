/* Write-side helpers shared by Server Actions. */
import { mkdir, unlink, writeFile } from 'node:fs/promises';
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

const isFile = (f: FormDataEntryValue | null): f is File => !!f && typeof f === 'object' && f.size > 0;

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || 'uploads');
const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = /\.(jpe?g|png|webp|gif|heic|heif|pdf|docx?|xlsx?)$/i;

const realFiles = (files: FormDataEntryValue[]) => files.filter(isFile);
/** Says what is wrong with the files someone wants to send, or null. Call it before saving anything else. */
export function fileProblem(entries: FormDataEntryValue[]): string | null {
  const files = realFiles(entries);
  if (files.length > 12) return 'Please send up to 12 files at a time.';
  const big = files.find(f => f.size > MAX_FILE), bad = files.find(f => !FILE_TYPES.test(f.name));
  return big ? `${big.name} is larger than 10 MB.` : bad ? `${bad.name} cannot be sent. Use photos, PDF, Word or Excel files.` : null;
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
export async function storeImage(prefix: 'employee' | 'catalog', photo: { data: Buffer; ext: string }) {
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

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
