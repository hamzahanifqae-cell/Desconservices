'use server';
/* All data-changing actions for the three portals. Every action re-checks the signed-in user. */
import { checkNewPassword, emailError, nameError, noInbox, phoneError } from '@/lib/validate';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { and, eq, inArray, isNotNull, isNull, lte, ne, not } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { createSession, currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { clearAttempts, countAttempt, tooMany } from '@/lib/throttle';
import { acceptOneJob, notify, setStatus, fileProblem, freeEmployees, readPhoto, saveFiles, setClientPhoto, setPhoto, str } from '@/lib/mutate';
import { EMERGENCY_TERMS_VERSION, termsText } from '@/lib/emergency';
import { accountBlockedEmail, chatBlockedEmail, editAnsweredEmail, editAskedEmail, emergencyEmail } from '@/lib/email-templates';
import { adminInbox, appUrl, sendMail } from '@/lib/mail';
import { finishDraft } from '@/lib/drafts';
import { beforeBlock } from '@/lib/queries';
import { AMC_SERVICE, assignHold, canEdit, CITIES, code, CONTRACT_MONTHS, contractPeriod, dateInput, fmtDate, fmtTime, OPEN, TARGET, type Role, validId, viewerOf, type Viewer } from '@/lib/format';

export type Result = { ok?: boolean; error?: string; message?: string; id?: number | string };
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
type Client = NonNullable<Awaited<ReturnType<typeof currentClient>>>;
type Site = { city: string; name: string; address: string };

/** A site typed by the client: city, address and an optional name. */
function readSite(fd: FormData): Site | { error: string } {
  const city = str(fd, 'newCity'), address = str(fd, 'newAddress');
  if (!CITIES.includes(city)) return { error: 'Choose the city of the site.' };
  if (address.length < 3) return { error: 'Please add the site address.' };
  return { city, address, name: str(fd, 'newSite') || `${city} site` };
}

/** Checks the fields that a new request and an edited one share. `amc`: a yearly contract, which also has a period. `keepDay`: a day that is accepted even if it has passed. */
function readCard(c: Client, fd: FormData, amc: boolean, keepDay?: string) {
  const plantId = str(fd, 'plantId');
  let newSite: Site | null = null;
  if (plantId === '__new') {
    const site = readSite(fd);
    if ('error' in site) return site;
    newSite = site;
  } else if (!c.plants.some(p => p.id === plantId)) return { error: 'Choose one of your plants.' };
  const urgency = ['Normal', 'Urgent', 'Emergency'].includes(str(fd, 'urgency')) ? str(fd, 'urgency') : 'Normal';
  const description = str(fd, 'description');
  if (description.length < 5) return { error: 'Please describe the work in a few words.' };
  const day = str(fd, 'date'), preferredDate = new Date(day);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || isNaN(preferredDate.getTime())) return { error: 'Please choose a valid date.' };
  if (day < dateInput(new Date()) && day !== keepDay) return { error: 'The preferred date cannot be before today.' };
  const people = Math.min(200, Math.max(1, Math.round(Number(fd.get('people'))) || 1));
  const contractMonths = amc ? Number(fd.get('contractMonths')) : null;
  if (contractMonths !== null && !CONTRACT_MONTHS.includes(contractMonths)) return { error: 'Please choose the contract duration.' };
  return { plantId, newSite, urgency, description, day, preferredDate, people, contractMonths };
}

/** The chosen plant's id, after adding it when the client typed a new site. */
async function savePlant(clientId: string, card: { plantId: string; newSite: Site | null }) {
  if (!card.newSite) return card.plantId;
  const id = `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  await db.insert(s.plants).values({ id, clientId, ...card.newSite });
  return id;
}

/** The client's own details, on the profile page. The email stays: it is how they sign in. */
export async function saveMyDetails(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const name = str(fd, 'name'), contactName = str(fd, 'contactName'), phone = str(fd, 'phone');
  const contactRole = str(fd, 'contactRole').slice(0, 100), industry = str(fd, 'industry').slice(0, 100);
  if (name.length < 2 || name.length > 100) return fail('Please enter the company name.');
  const wrong = nameError(contactName) || (phone && phoneError(phone));
  if (wrong) return fail(wrong);
  const city = str(fd, 'city');
  if (city && !CITIES.includes(city)) return fail('Please choose your city from the list.');
  await db.update(s.clients).set({ name, contactName: contactName.slice(0, 100), contactRole, phone, industry, city }).where(eq(s.clients.id, c.id));
  if (name !== c.name) await notify('admin', `${c.name} changed their company name to ${name}`, '/admin/clients');
  return done({ message: 'Your details are saved.' });
}

export async function setMyClientPhoto(fd: FormData): Promise<Result> {
  const c = await currentClient(); if (!c) return fail('Please sign in again.');
  const photo = await readPhoto(fd);
  if (!photo) return fail('Choose a picture first.');
  if ('error' in photo) return fail(photo.error);
  await setClientPhoto(c.id, photo);
  return done({ message: 'Photo saved' });
}
export async function removeMyClientPhoto(): Promise<Result> {
  const c = await currentClient(); if (!c) return fail('Please sign in again.');
  await setClientPhoto(c.id, null);
  return done({ message: 'Photo removed' });
}

export async function addMySite(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const site = readSite(fd);
  if ('error' in site) return fail(site.error);
  if (c.plants.length >= 100) return fail('You have reached the most sites one account can have. Please contact Desconservices.');
  await savePlant(c.id, { plantId: '', newSite: site });
  return done({ message: `${site.name} added.` });
}

export async function changeMyPassword(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  const tries = `pw:client:${c.id}`; // someone at an unlocked phone must not be able to guess the old password
  if (await tooMany(tries, 6)) return fail('Too many wrong tries. Please wait 15 minutes and try again.');
  if (!c.passwordHash || !await bcrypt.compare(String(fd.get('current') ?? ''), c.passwordHash)) {
    await countAttempt(tries);
    return fail('Your current password is not right.');
  }
  await clearAttempts(tries);
  const passwordHash = await bcrypt.hash(pw.password, 10);
  await db.transaction(async tx => {
    await tx.update(s.clients).set({ passwordHash }).where(eq(s.clients.id, c.id));
    await tx.update(s.credentialClaims).set({ passwordEnc: '', expiresAt: new Date() }).where(and(eq(s.credentialClaims.clientId, c.id), isNull(s.credentialClaims.revealedAt))); // an unopened link would show the old password
    await tx.delete(s.sessions).where(and(eq(s.sessions.role, 'client'), eq(s.sessions.userId, c.id)));
  });
  await createSession('client', c.id); // this device stays signed in, all others are signed out
  return done({ message: 'Password changed. Your other devices were signed out.' });
}

/** What to save when a request becomes an emergency: the accepted terms, and the start of the alarm in the admin portal. */
function readEmergency(c: Client, fd: FormData) {
  const given = str(fd, 'terms');
  if (!given) return { error: 'Please read and accept the emergency terms first.' };
  if (given !== EMERGENCY_TERMS_VERSION) return { error: 'The emergency terms have changed. Please close this form, reload the page and read them again.' };
  const now = new Date();
  return { termsAcceptedAt: now, termsAcceptedBy: c.contactName, termsText: termsText(), emergencyAt: now, emergencySeenAt: null, emergencySeenBy: null };
}

/** Tells the office's inbox about an emergency. Sent after the answer, so a slow mail server does not keep the client waiting. */
async function mailEmergency(c: Client, id: number) {
  const r = (await loadRequest(id))!, service = await titleOf(r);
  const [plant] = await db.select().from(s.plants).where(eq(s.plants.id, r.plantId));
  const mail = emergencyEmail({
    number: code(id), service, companyName: c.name, contactName: c.contactName, phone: c.phone, site: `${plant.name}, ${plant.city}`, description: r.description,
    submitted: `${fmtDate(r.emergencyAt!)}, ${fmtTime(r.emergencyAt!)}`, accepted: `${fmtDate(r.termsAcceptedAt!)}, ${fmtTime(r.termsAcceptedAt!)}`, acceptedBy: r.termsAcceptedBy!, url: `${appUrl()}/admin/requests/${id}`,
  });
  after(() => sendMail({ to: adminInbox(), subject: `EMERGENCY ${code(id)}: ${c.name}, ${service}`, ...mail, replyTo: { name: c.contactName, address: c.email } }));
}

export async function createRequest(fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const custom = fd.get('custom') === '1';
  // while the AMC service is switched off, its button sends a custom request that still carries the period
  const card = readCard(c, fd, custom ? fd.has('contractMonths') : str(fd, 'serviceId') === AMC_SERVICE);
  if ('error' in card) return fail(card.error!);
  const { urgency, description, preferredDate, people, contractMonths } = card;
  const emergency = urgency === 'Emergency' ? readEmergency(c, fd) : null;
  if (emergency && 'error' in emergency) return fail(emergency.error!);
  let serviceId: string | null = null, title: string | null = null, categoryId: string | null = null;
  if (custom) {
    title = str(fd, 'title');
    if (!title) return fail('Please give the job a short title.');
    categoryId = str(fd, 'category') || null;
    if (categoryId) {
      const [cat] = await db.select({ id: s.categories.id }).from(s.categories).where(and(eq(s.categories.id, categoryId), eq(s.categories.active, true)));
      categoryId = cat?.id ?? null; // switched off meanwhile: the office picks the trade
    }
  } else {
    serviceId = str(fd, 'serviceId');
    const [sv] = await db.select({ id: s.services.id }).from(s.services).innerJoin(s.categories, eq(s.services.categoryId, s.categories.id))
      .where(and(eq(s.services.id, serviceId), eq(s.services.active, true), eq(s.categories.active, true)));
    if (!sv) return fail('This service is no longer offered. Please choose another one, or describe a custom need.');
  }
  const problem = fileProblem(fd.getAll('files')); // checked first, so a refused file never leaves a half-made request behind
  if (problem) return fail(problem);
  const plantId = await savePlant(c.id, card);
  const [row] = await db.insert(s.requests).values({ clientId: c.id, plantId, serviceId, custom, categoryId, title, description, urgency, preferredDate, people, contractMonths, status: 'new', ...emergency }).returning({ id: s.requests.id });
  await db.insert(s.events).values({ requestId: row.id, status: 'new', by: c.contactName, note: custom ? 'Custom request' : '' });
  try { await saveFiles(row.id, 'request', fd.getAll('files')); } catch (e) { return fail((e as Error).message); }
  const r = (await loadRequest(row.id))!;
  await notify('admin', `${urgency === 'Emergency' ? 'Emergency: ' : custom ? 'New custom request: ' : 'New request: '}${c.name} — ${await titleOf(r)}${contractMonths ? `, ${contractPeriod(contractMonths)}` : ''}`, `/admin/requests/${row.id}`);
  if (emergency) await mailEmergency(c, row.id);
  await finishDraft(c, str(fd, 'draft'), row.id, await titleOf(r));
  return done({ id: row.id, message: `${code(row.id)} sent. An expert will be assigned ${TARGET[urgency]}.` });
}

const logEdit = (requestId: number, status: string, by: string, note = '') => db.insert(s.events).values({ requestId, status, by, note });
const TOO_LATE = 'An engineer is already assigned, so this request can no longer be edited. Please send us a message instead.';

/** Client: asks the office for permission to correct a request. */
export async function askToEdit(id: number, fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r || r.clientId !== c.id) return fail('Request not found.');
  if (!canEdit(r.status, await teamOf(id))) return fail(TOO_LATE);
  const reason = str(fd, 'reason').slice(0, 300);
  if (reason.length < 3) return fail('Please say what needs to be corrected.');
  const [row] = await db.update(s.requests).set({ editState: 'asked', editReason: reason }).where(and(eq(s.requests.id, id), isNull(s.requests.editState))).returning({ id: s.requests.id });
  if (!row) return fail('You have already asked to edit this request.');
  await logEdit(id, 'edit_asked', c.contactName, reason);
  await notify('admin', `${c.name} asks to edit ${code(id)}: ${reason}`, `/admin/requests/${id}`);
  const mail = editAskedEmail({ number: code(id), service: await titleOf(r), companyName: c.name, contactName: c.contactName, reason, url: `${appUrl()}/admin/requests/${id}` });
  // Sent after the answer, so a slow mail server does not keep the client waiting.
  after(() => sendMail({ to: adminInbox(), subject: `${c.name} asks to edit ${code(id)}`, ...mail, replyTo: { name: c.contactName, address: c.email } }));
  return done({ message: 'Sent. We will tell you when you can edit the request.' });
}

/** Client: saves the one edit that the office allowed. */
export async function editRequest(id: number, fd: FormData): Promise<Result> {
  const c = await currentClient();
  if (!c) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r || r.clientId !== c.id) return fail('Request not found.');
  if (!canEdit(r.status, await teamOf(id))) return fail(TOO_LATE);
  if (r.editState !== 'allowed') return fail('Please ask for permission to edit this request first.');
  const oldDay = dateInput(r.preferredDate);
  const card = readCard(c, fd, r.serviceId === AMC_SERVICE || r.contractMonths !== null, oldDay);
  if ('error' in card) return fail(card.error!);
  // turning a request into an emergency rings the office like a new one; turning it back stops the alarm
  const becomes = card.urgency === 'Emergency' && r.urgency !== 'Emergency';
  const accepted = card.urgency === 'Emergency' && !r.termsAcceptedAt ? readEmergency(c, fd) : null;
  if (accepted && 'error' in accepted) return fail(accepted.error!);
  const alarm = card.urgency !== 'Emergency' ? { emergencyAt: null, emergencySeenAt: null, emergencySeenBy: null } : becomes ? { emergencyAt: new Date(), emergencySeenAt: null, emergencySeenBy: null } : {};
  const site = (pid: string) => c.plants.find(p => p.id === pid)?.name ?? 'Another site';
  const changes = [
    card.people !== r.people && `People needed: ${r.people} → ${card.people}`,
    card.day !== oldDay && `Preferred date: ${fmtDate(r.preferredDate)} → ${fmtDate(card.preferredDate)}`,
    card.contractMonths !== r.contractMonths && `Contract duration: ${r.contractMonths ? contractPeriod(r.contractMonths) : 'not given'} → ${contractPeriod(card.contractMonths!)}`,
    card.urgency !== r.urgency && `Urgency: ${r.urgency} → ${card.urgency}`,
    (card.newSite || card.plantId !== r.plantId) && `Site: ${site(r.plantId)} → ${card.newSite?.name ?? site(card.plantId)}`,
    card.description !== r.description && 'Description changed',
  ].filter(Boolean).join('. ');
  if (!changes) return fail('You have not changed anything yet.');
  // the permission is used up in the same step, and only while nobody is assigned (assigning takes the permission away)
  const [row] = await db.update(s.requests).set({ urgency: card.urgency, description: card.description, preferredDate: card.preferredDate, people: card.people, contractMonths: card.contractMonths, editState: null, editReason: null, ...alarm, ...accepted })
    .where(and(eq(s.requests.id, id), eq(s.requests.editState, 'allowed'), eq(s.requests.status, r.status))).returning({ id: s.requests.id });
  if (!row) return fail('This request has just changed. Please check it and try again.');
  const plantId = await savePlant(c.id, card);
  if (plantId !== r.plantId) await db.update(s.requests).set({ plantId }).where(eq(s.requests.id, id));
  await logEdit(id, 'edited', c.contactName, changes);
  await notify('admin', `${c.name} edited ${code(id)}. ${changes}`, `/admin/requests/${id}`);
  if (becomes) await mailEmergency(c, id);
  return done({ message: `${code(id)} updated` });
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
    await freeEmployees(id);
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

/** The signed-in person, if they belong to this job's chat. Not exported: exports here can be called from the browser. */
async function chatViewer(role: Role, id: number): Promise<Viewer | null> {
  const r = await loadRequest(id);
  if (!r) return null;
  if (role === 'admin') { const a = await currentAdmin(); return a && viewerOf(role, a); }
  if (role === 'client') { const c = await currentClient(); return c && c.id === r.clientId ? viewerOf(role, { id: c.id, name: c.contactName }) : null; }
  const e = await currentEmployee();
  return e && (await teamOf(id)).some(t => t.id === e.id) ? viewerOf('employee', e) : null;
}

export async function sendMessage(role: Role, fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const text = str(fd, 'text').slice(0, 2000);
  if (!text) return fail('Write a message first.');
  const me = await chatViewer(role, id);
  if (!me) return fail('Not allowed.');
  const [stopped] = await db.select({ at: s.chatBlocks.at }).from(s.chatBlocks).where(and(eq(s.chatBlocks.requestId, id), eq(s.chatBlocks.person, me.key)));
  if (stopped) return fail('The office has blocked you in this chat. You cannot send messages or see new ones.');
  await db.insert(s.messages).values({ requestId: id, fromName: me.name, role: me.role, text });
  return done();
}

/** Records that the signed-in person has read the job's messages up to the last one on their screen. */
export async function markChatRead(role: Role, id: number, lastId: number): Promise<Result> {
  if (validId(lastId) === null) return fail('Not allowed.');
  const me = await chatViewer(role, id);
  if (!me) return fail('Not allowed.');
  const mine = and(eq(s.messages.role, me.role), me.role === 'employee' ? eq(s.messages.fromName, me.name) : undefined)!;
  const seen = await db.select({ messageId: s.messages.id }).from(s.messages).where(and(eq(s.messages.requestId, id), lte(s.messages.id, lastId), not(mine), beforeBlock(me.key)));
  if (seen.length) await db.insert(s.messageReads).values(seen.map(m => ({ ...m, reader: me.key }))).onConflictDoNothing(); // keeps the first reading time
  return done();
}

/** Marks one notification read (when it is opened), or all of them when no id is given. Only ever the signed-in person's own. */
export async function markNotificationsRead(role: Role, id?: number): Promise<Result> {
  if (id !== undefined && validId(id) === null) return fail('Not allowed.');
  let to = '';
  if (role === 'admin') { if (!(await currentAdmin())) return fail('Not allowed.'); to = 'admin'; }
  else if (role === 'client') { const c = await currentClient(); if (!c) return fail('Not allowed.'); to = `client:${c.id}`; }
  else { const e = await currentEmployee(); if (!e) return fail('Not allowed.'); to = `emp:${e.id}`; }
  await db.update(s.notifications).set({ read: true }).where(and(eq(s.notifications.to, to), id === undefined ? undefined : eq(s.notifications.id, id)));
  return done();
}

/* ======================= ADMIN ======================= */
async function admin() { return currentAdmin(); }

/** Blocks or unblocks a client's account and tells the client by email. A blocked client is signed out everywhere and cannot sign in; requests and history stay. */
export async function setClientBlocked(clientId: string, block: boolean): Promise<Result> {
  if (!await admin()) return fail('Please sign in again.');
  const [c] = await db.update(s.clients).set({ blockedAt: block ? new Date() : null })
    .where(and(eq(s.clients.id, String(clientId)), block ? isNull(s.clients.blockedAt) : not(isNull(s.clients.blockedAt)))).returning();
  if (!c) return fail(`This client is already ${block ? 'blocked' : 'unblocked'}.`); // also a second click, so only one email goes out
  if (block) await db.delete(s.sessions).where(and(eq(s.sessions.role, 'client'), eq(s.sessions.userId, c.id)));
  const word = block ? 'blocked' : 'unblocked';
  const mailed = noInbox(c.email) ? { ok: false } : await sendMail({
    to: c.email, replyTo: adminInbox(), subject: `Your Desconservices account has been ${word}`,
    ...accountBlockedEmail({ blocked: block, contactName: c.contactName, companyName: c.name, email: c.email, loginUrl: `${appUrl()}/client/login` }),
  });
  return done({ message: mailed.ok ? `${c.name} is ${word}. An email was sent to ${c.email}.` : `${c.name} is ${word}, but the email to ${c.email} could not be sent. Please tell the client yourself.` });
}

/** Blocks the client or an engineer in one job's chat, or lets them back in. A blocked person cannot write or see new messages; after unblocking they see everything. They are told by email. */
export async function setChatBlocked(id: number, person: string, block: boolean): Promise<Result> {
  if (!await admin()) return fail('Please sign in again.');
  const r = await loadRequest(id); if (!r) return fail('Request not found.');
  const b = s.chatBlocks;
  const engineer = (await teamOf(r.id)).find(t => person === `emp:${t.id}`);
  const inChat = !!engineer || person === `client:${r.clientId}`;
  if (block && !inChat) return fail('This person is not in this chat.');
  const changed = block
    ? await db.insert(b).values({ requestId: r.id, person }).onConflictDoNothing().returning()
    : await db.delete(b).where(and(eq(b.requestId, r.id), eq(b.person, String(person)))).returning();
  if (!changed.length) return fail(`This person is already ${block ? 'blocked' : 'unblocked'}.`); // also a second click, so only one email goes out
  const word = block ? 'blocked' : 'unblocked';
  if (!inChat) return done({ message: 'Unblocked. This engineer is no longer on the job, so no email was sent.' });
  const [to] = engineer
    ? await db.select({ name: s.employees.name, email: s.employees.email }).from(s.employees).where(eq(s.employees.id, engineer.id))
    : await db.select({ name: s.clients.contactName, email: s.clients.email, accountBlocked: s.clients.blockedAt }).from(s.clients).where(eq(s.clients.id, r.clientId));
  if ('accountBlocked' in to && to.accountBlocked) return done({ message: `${to.name} is ${word} in this chat. No email was sent, because the whole account is blocked.` });
  const mailed = noInbox(to.email) ? { ok: false } : await sendMail({
    to: to.email, replyTo: adminInbox(), subject: `You have been ${word} in the chat of ${code(r.id)}`,
    ...chatBlockedEmail({ blocked: block, name: to.name, code: code(r.id), service: await titleOf(r), url: `${appUrl()}/${engineer ? 'employee/jobs' : 'client/requests'}/${r.id}#messages` }),
  });
  return done({ message: mailed.ok ? `${to.name} is ${word} in this chat. An email was sent to ${to.email}.` : `${to.name} is ${word} in this chat, but the email to ${to.email} could not be sent.` });
}

/** Answers a client who asked to edit a request. */
export async function answerEdit(id: number, allow: boolean): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r) return fail('Request not found.');
  if (allow && !canEdit(r.status, await teamOf(id))) return fail('An engineer is already assigned, so this request can no longer be edited.');
  const [row] = await db.update(s.requests).set(allow ? { editState: 'allowed' } : { editState: null, editReason: null }).where(and(eq(s.requests.id, id), eq(s.requests.editState, 'asked'))).returning({ id: s.requests.id });
  if (!row) return fail('This has already been answered.');
  await logEdit(id, allow ? 'edit_allowed' : 'edit_refused', a.name);
  await notify(`client:${r.clientId}`, allow ? `You can now edit ${code(id)}` : `${code(id)} cannot be edited. Send us a message if you need help.`, `/client/requests/${id}`);
  const [c] = await db.select({ email: s.clients.email, contactName: s.clients.contactName }).from(s.clients).where(eq(s.clients.id, r.clientId));
  if (c) {
    const mail = editAnsweredEmail({ allowed: allow, number: code(id), service: await titleOf(r), contactName: c.contactName, reason: r.editReason ?? '', url: `${appUrl()}/client/requests/${id}` });
    after(() => sendMail({ to: c.email, subject: allow ? `You can now edit ${code(id)}` : `${code(id)} cannot be edited`, ...mail }));
  }
  return done({ message: allow ? 'Allowed. The client can edit the request once.' : 'Refused. The client has been told.' });
}

/** Admin: stops the alarm of an emergency request, for everyone in the office. */
export async function acknowledgeEmergency(id: number): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  if (validId(id) === null) return fail('Request not found.');
  const [row] = await db.update(s.requests).set({ emergencySeenAt: new Date(), emergencySeenBy: a.name })
    .where(and(eq(s.requests.id, id), isNotNull(s.requests.emergencyAt), isNull(s.requests.emergencySeenAt))).returning({ id: s.requests.id });
  if (row) await logEdit(id, 'emergency_seen', a.name); // nothing to do when someone else was faster
  return done({ message: `${code(id)} acknowledged` });
}

export async function assignRequest(id: number, employeeIds: string[]): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r || !['new', 'review', 'assigned'].includes(r.status)) return fail('This request cannot be assigned now.');
  employeeIds = [...new Set(employeeIds)];
  const [quote] = await db.select({ status: s.quotations.status }).from(s.quotations).where(and(eq(s.quotations.requestId, id), inArray(s.quotations.status, ['sent', 'accepted'])));
  const hold = assignHold({ urgency: r.urgency, proposal: quote ?? null });
  if (hold) return fail(hold === 'quote' ? 'Send the client a quotation first. You can assign people once they accept it.' : 'The client has not accepted the quotation yet. You can assign people once they do.');
  // the office decides how many to send, whatever number the client asked for
  if (!employeeIds.length) return fail('Select at least one employee.');
  const emps = await db.select().from(s.employees).where(inArray(s.employees.id, employeeIds));
  if (emps.length !== employeeIds.length) return fail('Unknown employee selected.');
  if (emps.some(e => e.status === 'leave')) return fail('One of the selected employees is on leave.');
  await db.update(s.requests).set({ editState: null, editReason: null }).where(eq(s.requests.id, id)); // assigning ends any edit by the client
  // people who stay on the job keep their answer; only the others are added or taken off
  const before = await teamOf(id), prev = before.map(t => t.id);
  const added = employeeIds.filter(e => !prev.includes(e)), removed = prev.filter(e => !employeeIds.includes(e));
  if (removed.length) {
    await db.delete(s.assignments).where(and(eq(s.assignments.requestId, id), inArray(s.assignments.employeeId, removed)));
    await freeEmployees(id, removed);
  }
  if (added.length) await db.insert(s.assignments).values(added.map(employeeId => ({ requestId: id, employeeId })));
  const names = emps.map(e => e.name).join(', ');
  await setStatus(id, !added.length && before.every(t => t.accepted || removed.includes(t.id)) ? 'accepted' : 'assigned', a.name, `Assigned to ${names}`);
  const title = await titleOf(r);
  const [plant] = await db.select().from(s.plants).where(eq(s.plants.id, r.plantId));
  for (const e of emps.filter(e => !prev.includes(e.id))) await notify(`emp:${e.id}`, `New job assigned: ${title} at ${plant.name}`, `/employee/jobs/${id}`);
  for (const e of removed) await notify(`emp:${e}`, `You are no longer needed for ${code(id)}: ${title}`, '/employee');
  if (r.status === 'review') for (const e of prev.filter(e => !removed.includes(e))) await notify(`emp:${e}`, `The team for ${code(id)} is ready`, `/employee/jobs/${id}`);
  await notify(`client:${r.clientId}`, `${code(id)}: ${names} assigned to your request`, `/client/requests/${id}`);
  const busy = emps.filter(e => e.status === 'on_job' && added.includes(e.id)).map(e => e.name);
  return done({ message: `Assigned and notified ${emps.length} employee${emps.length > 1 ? 's' : ''}.${busy.length ? ` ${busy.join(' and ')} can accept after completing the current job.` : ''}` });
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

export async function addEmployee(fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const name = str(fd, 'name');
  const email = str(fd, 'email').toLowerCase(), phone = str(fd, 'phone');
  const wrong = nameError(name) || emailError(email) || (phone && phoneError(phone));
  if (wrong) return fail(wrong);
  const [exists] = await db.select({ id: s.employees.id }).from(s.employees).where(eq(s.employees.email, email));
  if (exists) return fail('An employee with this email already exists.');
  const photo = await readPhoto(fd);
  if (photo && 'error' in photo) return fail(photo.error);
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  const id = `e${Date.now().toString(36)}`;
  const passwordHash = await bcrypt.hash(pw.password, 10);
  await db.insert(s.employees).values({ id, name, email, passwordHash, trade: str(fd, 'trade'), skills: [str(fd, 'skill')], city: str(fd, 'city'), phone: phone || '—', experience: Number(fd.get('experience')) || 1 });
  const cert = str(fd, 'cert');
  if (cert) await db.insert(s.certificates).values({ employeeId: id, name: cert, expiresAt: str(fd, 'certExp') ? new Date(str(fd, 'certExp')) : new Date(Date.now() + 365 * 864e5) });
  if (photo) await setPhoto(id, photo);
  return done({ message: `${name} added — they can sign in with ${email}` });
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

/** The office can change anyone's picture. */
export async function setEmployeePhoto(employeeId: string, fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const photo = await readPhoto(fd);
  if (!photo) return fail('Choose a picture first.');
  if ('error' in photo) return fail(photo.error);
  return (await setPhoto(employeeId, photo)) ? done({ message: 'Photo saved' }) : fail('Employee not found.');
}
export async function removeEmployeePhoto(employeeId: string): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  return (await setPhoto(employeeId, null)) ? done({ message: 'Photo removed' }) : fail('Employee not found.');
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
  if (!['assigned', 'accepted'].includes(j.r.status) || j.me.accepted) return fail('This job cannot be accepted now.');
  const busy = await acceptOneJob(id, j.e.id);
  if (busy) return fail(`Please complete ${code(busy.id)} first. Then you can accept this job.`);
  // the job counts as accepted once everyone on the team has said yes
  const everyone = (await teamOf(id)).every(t => t.accepted);
  await setStatus(id, everyone ? 'accepted' : 'assigned', j.e.name, `${j.e.name} accepted`);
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
  await freeEmployees(id, [j.e.id]);
  // one person less than the office chose, so the request goes back to the office's "to assign" list (teammates keep their place)
  await setStatus(id, 'review', j.e.name, `${j.e.name} declined: ${reason}`);
  await notify('admin', `${j.e.name} declined ${code(id)} (${reason}). Please reassign.`, `/admin/requests/${id}`);
  return done({ message: 'Job declined. The office has been told.' });
}

export async function resumeJob(id: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'on_hold') return fail('That step is not possible now.');
  await setStatus(id, 'in_progress', j.e.name, 'Work resumed');
  return done({ message: 'Work resumed' });
}

export async function completeSafety(id: number, checks: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  // 'on_way' is a step from before the shorter workflow; a job left there can still be started
  if (!['assigned', 'accepted', 'on_way'].includes(j.r.status) || !j.me.accepted) return fail('This job cannot be started now.');
  if (!j.team.every(t => t.accepted)) return fail('Please wait until everyone on the team has accepted.');
  if (checks < 4) return fail('Tick every safety item before starting.');
  // nobody can work on two jobs at once
  const [other] = await db.select({ id: s.requests.id, who: s.employees.id, name: s.employees.name }).from(s.assignments)
    .innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id)).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id))
    .where(and(inArray(s.assignments.employeeId, j.team.map(t => t.id)), eq(s.assignments.accepted, true), ne(s.requests.id, id), inArray(s.requests.status, ['in_progress', 'on_hold']))).limit(1);
  if (other) return fail(other.who === j.e.id ? `Please complete ${code(other.id)} first. Then you can start this job.` : `${other.name} is still working on ${code(other.id)}. You can start when it is completed.`);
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
  const hours = Number(fd.get('hours'));
  if (!(hours >= 0.5 && hours <= 999)) return fail('Enter the hours worked, at least 0.5.');
  if (!signedBy) return fail('Enter the client representative’s name.');
  if (nameError(signedBy)) return fail(nameError(signedBy));
  if (!signature.startsWith('data:image/png;base64,') || signature.length > 600_000) return fail('Please ask the client to sign.');
  try { await saveFiles(id, 'report', fd.getAll('photos')); } catch (e) { return fail((e as Error).message); }
  await db.insert(s.reports).values({ requestId: id, employeeId: j.e.id, work, hours, parts: str(fd, 'parts'), signedBy, signature })
    .onConflictDoUpdate({ target: s.reports.requestId, set: { work, hours, parts: str(fd, 'parts'), signedBy, signature, at: new Date() } });
  await setStatus(id, 'completed', j.e.name, 'Job report submitted');
  await freeEmployees(id); // the work is done, so the team can take the next job
  await notify(`client:${j.r.clientId}`, `${code(id)} is complete. Please confirm and rate.`, `/client/requests/${id}`);
  await notify('admin', `${j.e.name} completed ${code(id)}`, `/admin/requests/${id}`);
  return done({ message: 'Report submitted. Great work!' });
}

/** Employees can only change their own picture. */
export async function setMyPhoto(fd: FormData): Promise<Result> {
  const e = await currentEmployee(); if (!e) return fail('Please sign in again.');
  const photo = await readPhoto(fd);
  if (!photo) return fail('Choose a picture first.');
  if ('error' in photo) return fail(photo.error);
  await setPhoto(e.id, photo);
  return done({ message: 'Photo saved' });
}
export async function removeMyPhoto(): Promise<Result> {
  const e = await currentEmployee(); if (!e) return fail('Please sign in again.');
  await setPhoto(e.id, null);
  return done({ message: 'Photo removed' });
}

export async function toggleAvailability(): Promise<Result> {
  const e = await currentEmployee(); if (!e) return fail('Please sign in again.');
  if (e.status === 'on_job') return fail('You are on a job. Finish it before changing availability.');
  const status = e.status === 'leave' ? 'available' : 'leave';
  await db.update(s.employees).set({ status }).where(eq(s.employees.id, e.id));
  return done({ message: status === 'leave' ? 'Marked on leave. No new jobs will be assigned.' : 'You are available for new jobs.' });
}
