'use server';
/* All data-changing actions for the three portals. Every action re-checks the signed-in user. */
import { revalidatePath } from 'next/cache';
import { and, eq, inArray } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { notify, setStatus, freeEmployees, saveFiles, str } from '@/lib/mutate';
import { CITIES, code, OPEN, SLA_HOURS, type Role, validId } from '@/lib/format';

export type Result = { ok?: boolean; error?: string; message?: string; id?: number };
const done = (r: Result = { ok: true }): Result => { revalidatePath('/', 'layout'); return { ok: true, ...r }; };
const fail = (error: string): Result => ({ error });

async function loadRequest(id: number) {
  if (validId(id) === null) return null;
  const [r] = await db.select().from(s.requests).where(eq(s.requests.id, id));
  return r ?? null;
}
async function titleOf(r: typeof s.requests.$inferSelect) {
  if (r.custom) return r.title ?? 'Custom request';
  const [sv] = r.serviceId ? await db.select({ name: s.services.name }).from(s.services).where(eq(s.services.id, r.serviceId)) : [];
  return sv?.name ?? 'Service';
}
async function teamOf(id: number) {
  return db.select({ id: s.employees.id, name: s.employees.name, accepted: s.assignments.accepted }).from(s.assignments)
    .innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id)).where(eq(s.assignments.requestId, id));
}

/* ======================= CLIENT ======================= */
export async function createRequest(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const custom = fd.get('custom') === '1';
  let plantId = str(fd, 'plantId');
  let newSite: { city: string; name: string; address: string } | null = null;
  if (plantId === '__new') {
    const city = str(fd, 'newCity'), address = str(fd, 'newAddress');
    if (!CITIES.includes(city)) return fail('Choose the city of the site.');
    if (address.length < 3) return fail('Please add the site address.');
    newSite = { city, address, name: str(fd, 'newSite') || `${city} site` };
  } else if (!c.plants.some(p => p.id === plantId)) return fail('Choose one of your plants.');
  const urgency = ['Normal', 'Urgent', 'Emergency'].includes(str(fd, 'urgency')) ? str(fd, 'urgency') : 'Normal';
  const description = str(fd, 'description');
  if (description.length < 5) return fail('Please describe the work in a few words.');
  const date = new Date(str(fd, 'date') || Date.now());
  if (isNaN(date.getTime())) return fail('Please choose a valid date.');
  let serviceId: string | null = null, title: string | null = null, categoryId: string | null = null;
  if (custom) {
    title = str(fd, 'title');
    if (!title) return fail('Please give the job a short title.');
    categoryId = str(fd, 'category') || null;
  } else {
    serviceId = str(fd, 'serviceId');
    const [sv] = await db.select().from(s.services).where(and(eq(s.services.id, serviceId), eq(s.services.active, true)));
    if (!sv) return fail('This service is not available.');
  }
  const people = Math.min(200, Math.max(1, Number(fd.get('people')) || 1));
  if (newSite) {
    plantId = `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    await db.insert(s.plants).values({ id: plantId, clientId: c.id, ...newSite });
  }
  const [row] = await db.insert(s.requests).values({ clientId: c.id, plantId, serviceId, custom, categoryId, title, description, urgency, preferredDate: date, people, status: 'new' }).returning({ id: s.requests.id });
  await db.insert(s.events).values({ requestId: row.id, status: 'new', by: c.contactName, note: custom ? 'Custom request' : '' });
  try { await saveFiles(row.id, 'request', fd.getAll('files') as File[]); } catch (e) { return fail((e as Error).message); }
  const r = (await loadRequest(row.id))!;
  await notify('admin', `${urgency === 'Emergency' ? 'Emergency: ' : custom ? 'New custom request: ' : 'New request: '}${c.name} — ${await titleOf(r)}`, `/admin/requests/${row.id}`);
  return done({ id: row.id, message: `${code(row.id)} sent. An expert will be assigned within ${SLA_HOURS[urgency]} hours.` });
}

export async function rateRequest(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const id = Number(fd.get('id'));
  const r = await loadRequest(id);
  if (!r || r.clientId !== c.id) return fail('Request not found.');
  if (r.status !== 'completed') return fail('This job is not waiting for sign-off.');
  const rating = Math.min(5, Math.max(1, Number(fd.get('rating')) || 5));
  await db.update(s.requests).set({ rating, ratingComment: str(fd, 'comment') || null }).where(eq(s.requests.id, id));
  await setStatus(id, 'closed', c.contactName, `Rated ${rating}/5`);
  for (const t of await teamOf(id)) {
    const [e] = await db.select().from(s.employees).where(eq(s.employees.id, t.id));
    await db.update(s.employees).set({ rating: Math.round(((e.rating * e.jobs + rating) / (e.jobs + 1)) * 10) / 10, jobs: e.jobs + 1 }).where(eq(s.employees.id, t.id));
    await notify(`emp:${t.id}`, `${code(id)} closed — client rated ${rating}/5`, '/employee/history');
  }
  await freeEmployees(id);
  await notify('admin', `${c.name} closed ${code(id)} with ${rating}/5`, `/admin/requests/${id}`);
  return done({ message: 'Thank you! Job closed.' });
}

/* ======================= SHARED ======================= */
export async function cancelRequest(role: Role, id: number, fd?: FormData): Promise<Result> {
  const r = await loadRequest(id);
  if (!r || !OPEN.includes(r.status)) return fail('This request cannot be cancelled.');
  if (role === 'client') {
    const c = await currentClient();
    if (!c || r.clientId !== c.id || !['new', 'review'].includes(r.status)) return fail('This request cannot be cancelled.');
    const reason = (fd ? str(fd, 'reason') : '').trim().slice(0, 500);
    if (!reason) return fail('Please select a reason for cancelling.');
    await setStatus(id, 'cancelled', c.contactName, `Cancelled by client: ${reason}`);
    await notify('admin', `${code(id)} was cancelled by the client (${reason})`, `/admin/requests/${id}`);
  } else {
    const a = await currentAdmin();
    if (!a) return fail('Please sign in again.');
    await setStatus(id, 'cancelled', a.name, 'Cancelled by Desconservices');
    await freeEmployees(id);
    await notify(`client:${r.clientId}`, `${code(id)} was cancelled by Desconservices`, `/client/requests/${id}`);
  }
  return done({ message: `${code(id)} cancelled` });
}

export async function sendMessage(role: Role, fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const text = str(fd, 'text').slice(0, 2000);
  if (!text) return fail('Write a message first.');
  const r = await loadRequest(id);
  if (!r) return fail('Request not found.');
  let from = '';
  if (role === 'client') { const c = await currentClient(); if (!c || c.id !== r.clientId) return fail('Not allowed.'); from = c.contactName; }
  else if (role === 'admin') { const a = await currentAdmin(); if (!a) return fail('Not allowed.'); from = a.name; }
  else { const e = await currentEmployee(); if (!e || !(await teamOf(id)).some(t => t.id === e.id)) return fail('Not allowed.'); from = e.name; }
  await db.insert(s.messages).values({ requestId: id, fromName: from, role, text });
  if (role !== 'client') await notify(`client:${r.clientId}`, `New message on ${code(id)} from ${from}`, `/client/requests/${id}`);
  if (role !== 'admin') await notify('admin', `Message from ${from} on ${code(id)}`, `/admin/requests/${id}`);
  // the assigned engineers also need to see new messages on their job (but not their own)
  for (const t of await teamOf(id)) if (!(role === 'employee' && t.name === from)) await notify(`emp:${t.id}`, `New message on ${code(id)} from ${from}`, `/employee/jobs/${id}`);
  return done();
}

export async function markNotificationsRead(role: Role): Promise<Result> {
  let to = '';
  if (role === 'admin') { if (!(await currentAdmin())) return fail('Not allowed.'); to = 'admin'; }
  else if (role === 'client') { const c = await currentClient(); if (!c) return fail('Not allowed.'); to = `client:${c.id}`; }
  else { const e = await currentEmployee(); if (!e) return fail('Not allowed.'); to = `emp:${e.id}`; }
  await db.update(s.notifications).set({ read: true }).where(eq(s.notifications.to, to));
  return done();
}

/* ======================= ADMIN ======================= */
async function admin() { return currentAdmin(); }

export async function assignRequest(id: number, employeeIds: string[]): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r || !['new', 'review', 'assigned'].includes(r.status)) return fail('This request cannot be assigned now.');
  if (!employeeIds.length) return fail('Select at least one employee.');
  const emps = await db.select().from(s.employees).where(inArray(s.employees.id, employeeIds));
  if (emps.length !== employeeIds.length) return fail('Unknown employee selected.');
  if (emps.some(e => e.status === 'leave')) return fail('One of the selected employees is on leave.');
  const prev = (await teamOf(id)).map(t => t.id);
  await db.delete(s.assignments).where(eq(s.assignments.requestId, id));
  await db.insert(s.assignments).values(employeeIds.map(employeeId => ({ requestId: id, employeeId })));
  const names = emps.map(e => e.name).join(', ');
  await setStatus(id, 'assigned', a.name, `Assigned to ${names}`);
  const title = await titleOf(r);
  const [plant] = await db.select().from(s.plants).where(eq(s.plants.id, r.plantId));
  for (const e of emps.filter(e => !prev.includes(e.id))) await notify(`emp:${e.id}`, `New job assigned: ${title} at ${plant.name}`, `/employee/jobs/${id}`);
  await notify(`client:${r.clientId}`, `${code(id)}: ${names} assigned to your request`, `/client/requests/${id}`);
  return done({ message: `Assigned and notified ${emps.length} employee${emps.length > 1 ? 's' : ''}` });
}

export async function adminSetStatus(id: number, action: 'review' | 'resume' | 'close'): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const r = await loadRequest(id); if (!r) return fail('Request not found.');
  if (action === 'review' && r.status === 'new') {
    await setStatus(id, 'review', a.name, 'Reviewing the request');
    await notify(`client:${r.clientId}`, `${code(id)} is being reviewed by our team`, `/client/requests/${id}`);
  } else if (action === 'resume' && r.status === 'on_hold') {
    await setStatus(id, 'in_progress', a.name, 'Resumed by office');
  } else if (action === 'close' && r.status === 'completed') {
    await setStatus(id, 'closed', a.name, "Closed on client's behalf");
    await freeEmployees(id);
  } else return fail('That change is not possible now.');
  return done({ message: 'Updated' });
}

const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export async function addService(fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const categoryId = str(fd, 'cat'), name = str(fd, 'name'), description = str(fd, 'desc');
  if (!name || !description) return fail('Name and description are required.');
  const [cat] = await db.select().from(s.categories).where(eq(s.categories.id, categoryId));
  if (!cat) return fail('Choose a category.');
  const existing = await db.select({ name: s.services.name }).from(s.services).where(eq(s.services.categoryId, categoryId));
  if (existing.some(e => e.name.trim().toLowerCase() === name.toLowerCase())) return fail(`${cat.name} already has a service called “${name}”.`);
  await db.insert(s.services).values({ id: `${categoryId}-${slug(name)}-${Date.now().toString(36)}`, categoryId, name, description, sort: 99 });
  return done({ message: `“${name}” added to ${cat.name}` });
}

export async function toggleService(serviceId: string, active: boolean): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  await db.update(s.services).set({ active }).where(eq(s.services.id, serviceId));
  return done({ message: active ? 'Service shown to clients' : 'Service hidden from clients' });
}

export async function addEmployee(fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const name = str(fd, 'name');
  const email = str(fd, 'email').toLowerCase() || name.toLowerCase().replace(/\s+/g, '.') + '@desconservices.demo';
  if (!name) return fail('Name is required.');
  const [exists] = await db.select({ id: s.employees.id }).from(s.employees).where(eq(s.employees.email, email));
  if (exists) return fail('An employee with this email already exists.');
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  const id = `e${Date.now().toString(36)}`;
  const passwordHash = await bcrypt.hash(pw.password, 10);
  await db.insert(s.employees).values({ id, name, email, passwordHash, trade: str(fd, 'trade'), skills: [str(fd, 'skill')], city: str(fd, 'city'), phone: str(fd, 'phone') || '—', experience: Number(fd.get('experience')) || 1 });
  const cert = str(fd, 'cert');
  if (cert) await db.insert(s.certificates).values({ employeeId: id, name: cert, expiresAt: str(fd, 'certExp') ? new Date(str(fd, 'certExp')) : new Date(Date.now() + 365 * 864e5) });
  return done({ message: `${name} added — they can sign in with ${email}` });
}

/** Password typed by the admin (Add employee / Reset password): at least 8 characters, typed twice. */
function checkNewPassword(fd: FormData): { password: string } | { error: string } {
  const password = String(fd.get('password') ?? '');
  if (password.length < 8) return { error: 'The password must be at least 8 characters.' };
  if (password !== String(fd.get('passwordConfirm') ?? '')) return { error: 'The two passwords do not match.' };
  return { password };
}

/** Admin sets a new password for an engineer and signs them out everywhere. */
export async function resetEmployeePassword(employeeId: string, fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  const [e] = await db.select({ id: s.employees.id, name: s.employees.name }).from(s.employees).where(eq(s.employees.id, employeeId));
  if (!e) return fail('This employee no longer exists.');
  await db.update(s.employees).set({ passwordHash: await bcrypt.hash(pw.password, 10) }).where(eq(s.employees.id, e.id));
  await db.delete(s.sessions).where(and(eq(s.sessions.role, 'employee'), eq(s.sessions.userId, e.id)));
  return done({ message: `New password set for ${e.name}` });
}

/* ======================= EMPLOYEE ======================= */
async function myJob(id: number) {
  const e = await currentEmployee();
  if (!e) return { error: 'Please sign in again.' } as const;
  const r = await loadRequest(id);
  const team = r ? await teamOf(id) : [];
  const me = team.find(t => t.id === e.id);
  if (!r || !me) return { error: 'Job not found.' } as const;
  return { e, r, me, team };
}

export async function acceptJob(id: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'assigned' || j.me.accepted) return fail('This job cannot be accepted now.');
  await db.update(s.assignments).set({ accepted: true }).where(and(eq(s.assignments.requestId, id), eq(s.assignments.employeeId, j.e.id)));
  await setStatus(id, 'accepted', j.e.name, `${j.e.name} accepted`);
  await db.update(s.employees).set({ status: 'on_job' }).where(eq(s.employees.id, j.e.id));
  await notify('admin', `${j.e.name} accepted ${code(id)}`, `/admin/requests/${id}`);
  await notify(`client:${j.r.clientId}`, `${j.e.name} confirmed your job ${code(id)}`, `/client/requests/${id}`);
  return done({ message: 'Job accepted' });
}

export async function declineJob(fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (!['assigned', 'accepted'].includes(j.r.status)) return fail('This job cannot be declined now.');
  const reason = str(fd, 'reason') || 'No reason given';
  await db.delete(s.assignments).where(and(eq(s.assignments.requestId, id), eq(s.assignments.employeeId, j.e.id)));
  const left = j.team.filter(t => t.id !== j.e.id);
  await setStatus(id, left.length ? j.r.status : 'review', j.e.name, `${j.e.name} declined: ${reason}`);
  await notify('admin', `${j.e.name} declined ${code(id)} (${reason}). Please reassign.`, `/admin/requests/${id}`);
  return done({ message: 'Job declined. The office has been told.' });
}

export async function jobStep(id: number, step: 'on_way' | 'resume'): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (step === 'on_way' && ['assigned', 'accepted'].includes(j.r.status) && j.me.accepted) {
    await setStatus(id, 'on_way', j.e.name, 'Travelling to site');
    await notify(`client:${j.r.clientId}`, `${j.e.name} is on the way for ${code(id)}`, `/client/requests/${id}`);
  } else if (step === 'resume' && j.r.status === 'on_hold') {
    await setStatus(id, 'in_progress', j.e.name, 'Work resumed');
  } else return fail('That step is not possible now.');
  return done({ message: step === 'on_way' ? 'Marked on the way' : 'Work resumed' });
}

export async function completeSafety(id: number, checks: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'on_way') return fail('Mark yourself on the way first.');
  if (checks < 4) return fail('Tick every safety item before starting.');
  await db.update(s.requests).set({ safetyAt: new Date(), safetyBy: j.e.name }).where(eq(s.requests.id, id));
  await setStatus(id, 'in_progress', j.e.name, 'Safety checklist completed');
  await notify(`client:${j.r.clientId}`, `${j.e.name} has arrived and started work on ${code(id)}`, `/client/requests/${id}`);
  return done({ message: 'Safety checklist saved. Work started.' });
}

export async function holdJob(fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'in_progress') return fail('Only a job in progress can be put on hold.');
  const reason = str(fd, 'reason');
  await setStatus(id, 'on_hold', j.e.name, reason);
  await notify('admin', `${code(id)} on hold: ${reason}`, `/admin/requests/${id}`);
  await notify(`client:${j.r.clientId}`, `${code(id)} is on hold: ${reason}`, `/client/requests/${id}`);
  return done({ message: 'Job put on hold' });
}

export async function submitReport(fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'in_progress') return fail('Only a job in progress can be completed.');
  const work = str(fd, 'work'), signedBy = str(fd, 'signedBy'), signature = str(fd, 'signature');
  if (!work) return fail('Describe the work done.');
  if (!signedBy) return fail('Enter the client representative’s name.');
  if (!signature.startsWith('data:image/png;base64,') || signature.length > 600_000) return fail('Please ask the client to sign.');
  try { await saveFiles(id, 'report', fd.getAll('photos') as File[]); } catch (e) { return fail((e as Error).message); }
  await db.insert(s.reports).values({ requestId: id, employeeId: j.e.id, work, hours: Number(fd.get('hours')) || 0, parts: str(fd, 'parts'), signedBy, signature })
    .onConflictDoUpdate({ target: s.reports.requestId, set: { work, signedBy, signature, at: new Date() } });
  await setStatus(id, 'completed', j.e.name, 'Job report submitted');
  await notify(`client:${j.r.clientId}`, `${code(id)} is complete. Please confirm and rate.`, `/client/requests/${id}`);
  await notify('admin', `${j.e.name} completed ${code(id)}`, `/admin/requests/${id}`);
  return done({ message: 'Report submitted. Great work!' });
}

export async function toggleAvailability(): Promise<Result> {
  const e = await currentEmployee(); if (!e) return fail('Please sign in again.');
  if (e.status === 'on_job') return fail('You are on a job. Finish it before changing availability.');
  const status = e.status === 'leave' ? 'available' : 'leave';
  await db.update(s.employees).set({ status }).where(eq(s.employees.id, e.id));
  return done({ message: status === 'leave' ? 'Marked on leave. No new jobs will be assigned.' : 'You are available for new jobs.' });
}
