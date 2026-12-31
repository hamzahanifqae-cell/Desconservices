'use server';
/* All data-changing actions for the three portals. Every action re-checks the signed-in user. */
import { checkNewPassword, emailError, givenPasswordError, nameError, noInbox, phoneError } from '@/lib/validate';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { and, count, eq, inArray, isNotNull, isNull, lte, ne, not } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { clientToChange, createSession, currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { clearAttempts, countAttempt, tooMany } from '@/lib/throttle';
import { dropImage, notify, setStatus, fileProblem, readPhoto, runQueue, saveFiles, setClientPhoto, setPhoto, str } from '@/lib/mutate';
import { TERMS_VERSION, termsText } from '@/lib/emergency';
import { accountBlockedEmail, chatBlockedEmail, editAnsweredEmail, editAskedEmail, emergencyEmail, leaveAskedEmail } from '@/lib/email-templates';
import { adminInbox, appUrl, sendMail } from '@/lib/mail';
import { finishDraft } from '@/lib/drafts';
import { beforeBlock, cameFromQueue, emergencyJobs, getBanner, getLeave, unfinishedJobs } from '@/lib/queries';
import { AMC_SERVICE, ASSIGNABLE, assignHold, canEdit, CITIES, code, CONTRACT_MONTHS, contractPeriod, dateInput, fmtDate, fmtTime, keepEmployee, OPEN, discountFor, priceTag, TARGET, type Role, validId, viewerOf, type Viewer } from '@/lib/format';

/** A question the office answers before something is saved. The form is then sent again with the chosen value as `answer`. */
export type Ask = { title: string; text: string; lines?: { name: string; note: string }[]; options: { value: string; label: string }[] };
export type Result = { ok?: boolean; error?: string; message?: string; id?: number | string; /** Nothing is saved yet. */ ask?: Ask };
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

/** The first own password, in place of the one from the email. Until then no other client action works. */
export async function setOwnPassword(fd: FormData): Promise<Result> {
  const c = await clientToChange();
  if (!c) return fail('Please sign in again.');
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  if (c.passwordHash && await bcrypt.compare(pw.password, c.passwordHash)) return fail('This is the password from the email. Please choose a different one.');
  const passwordHash = await bcrypt.hash(pw.password, 10);
  await db.transaction(async tx => {
    await tx.update(s.clients).set({ passwordHash, mustChangePassword: false }).where(eq(s.clients.id, c.id));
    await tx.delete(s.sessions).where(and(eq(s.sessions.role, 'client'), eq(s.sessions.userId, c.id))); // anyone else who used the emailed password is signed out
  });
  await createSession('client', c.id);
  return done({ message: 'Your new password is saved.' });
}

/** What to save when a request becomes an emergency: the accepted terms, and the start of the alarm in the admin portal. */
function readEmergency(c: Client, fd: FormData) {
  const given = str(fd, 'terms');
  if (!given) return { error: 'Please accept the terms and conditions first.' };
  if (given !== TERMS_VERSION) return { error: 'The terms and conditions have changed. Please close this form, reload the page and read them again.' };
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
  let serviceId: string | null = null, title: string | null = null, categoryId: string | null = null, price: number | null = null, priceDiscount: number | null = null;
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
    const [sv] = await db.select({ price: s.services.price, discount: s.services.discount }).from(s.services).innerJoin(s.categories, eq(s.services.categoryId, s.categories.id))
      .where(and(eq(s.services.id, serviceId), eq(s.services.active, true), eq(s.categories.active, true)));
    if (!sv) return fail('This service is no longer offered. Please choose another one, or describe a custom need.');
    priceDiscount = discountFor(await getBanner(), { id: serviceId, discount: sv.discount });
    // the client may have had the form open while the office changed the price
    if (fd.has('seenPrice') && str(fd, 'seenPrice') !== priceTag(sv.price, priceDiscount)) return fail('The price of this service has just changed. Please reload the page and check it. What you typed is kept.');
    price = sv.price;
  }
  const problem = fileProblem(fd.getAll('files')); // checked first, so a refused file never leaves a half-made request behind
  if (problem) return fail(problem);
  const plantId = await savePlant(c.id, card);
  const [row] = await db.insert(s.requests).values({ clientId: c.id, plantId, serviceId, custom, categoryId, title, description, urgency, preferredDate, people, contractMonths, price, priceDiscount, status: 'new', ...emergency }).returning({ id: s.requests.id });
  await db.insert(s.events).values({ requestId: row.id, status: 'new', by: c.contactName, note: custom ? 'Custom request' : '' });
  try { await saveFiles(row.id, 'request', fd.getAll('files')); } catch (e) { return fail((e as Error).message); }
  const r = (await loadRequest(row.id))!;
  await notify('admin', `${urgency === 'Emergency' ? 'Emergency: ' : custom ? 'New custom request: ' : 'New request: '}${c.name} — ${await titleOf(r)}${contractMonths ? `, ${contractPeriod(contractMonths)}` : ''}`, `/admin/requests/${row.id}`);
  if (emergency) await mailEmergency(c, row.id);
  await finishDraft(c, str(fd, 'draft'), row.id, await titleOf(r));
  return done({ id: row.id, message: `${code(row.id)} sent. ${TARGET[urgency] ? `An expert will be assigned ${TARGET[urgency]}.` : 'We will tell you when an expert is assigned.'}` });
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
  await runQueue();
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
    await runQueue();
    await notify('admin', `${code(id)} was cancelled by the client (${reason})`, `/admin/requests/${id}`);
  } else {
    const a = await currentAdmin();
    if (!a) return fail('Please sign in again.');
    await setStatus(id, 'cancelled', a.name, 'Cancelled by Desconservices');
    await runQueue();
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
  if (!r || !ASSIGNABLE.includes(r.status)) return fail('This request cannot be assigned now.');
  employeeIds = [...new Set(employeeIds)];
  const [quote] = await db.select({ status: s.quotations.status }).from(s.quotations).where(and(eq(s.quotations.requestId, id), inArray(s.quotations.status, ['sent', 'accepted'])));
  const hold = assignHold({ urgency: r.urgency, priced: r.price !== null, proposal: quote ?? null });
  if (hold) return fail(hold === 'quote' ? 'Send the client a quotation first. You can assign people once they accept it.' : 'The client has not accepted the quotation yet. You can assign people once they do.');
  // the office decides how many to send, whatever number the client asked for
  if (!employeeIds.length) return fail('Select at least one employee.');
  const emps = await db.select().from(s.employees).where(inArray(s.employees.id, employeeIds));
  if (emps.length !== employeeIds.length || emps.some(e => e.status === 'removed')) return fail('Unknown employee selected.');
  if (emps.some(e => e.status === 'leave')) return fail('One of the selected employees is on leave.');
  if (r.urgency === 'Emergency') {
    const taken = (await emergencyJobs()).find(x => x.id !== id && employeeIds.includes(x.employeeId));
    if (taken) return fail(`${emps.find(e => e.id === taken.employeeId)!.name} already has an emergency job (${code(taken.id)}). Please choose someone else.`);
  }
  // taken out of everyone's hands first, so nobody can start the work while the team changes
  const [free] = await db.update(s.requests).set({ status: 'assigned', editState: null, editReason: null }) // assigning ends any edit by the client
    .where(and(eq(s.requests.id, id), inArray(s.requests.status, ASSIGNABLE))).returning({ id: s.requests.id });
  if (!free) return fail('This request has just changed. Please check it and try again.');
  const prev = (await teamOf(id)).map(t => t.id);
  const added = employeeIds.filter(e => !prev.includes(e)), removed = prev.filter(e => !employeeIds.includes(e));
  if (removed.length) await db.delete(s.assignments).where(and(eq(s.assignments.requestId, id), inArray(s.assignments.employeeId, removed)));
  if (added.length) await db.insert(s.assignments).values(added.map(employeeId => ({ requestId: id, employeeId })));
  await db.update(s.assignments).set({ accepted: false }).where(eq(s.assignments.requestId, id));
  const names = emps.map(e => e.name).join(', ');
  await setStatus(id, 'assigned', a.name, `Assigned to ${names}`);
  const queued = !(await runQueue(id)).includes(id);
  const title = await titleOf(r);
  const [plant] = await db.select().from(s.plants).where(eq(s.plants.id, r.plantId));
  for (const e of emps.filter(e => !prev.includes(e.id))) await notify(`emp:${e.id}`, `${queued ? 'New job in your queue' : 'New job assigned'}: ${title} at ${plant.name}`, `/employee/jobs/${id}`);
  for (const e of removed) await notify(`emp:${e}`, `You are no longer needed for ${code(id)}: ${title}`, '/employee');
  if (r.status === 'review') for (const e of prev.filter(e => !removed.includes(e))) await notify(`emp:${e}`, `The team for ${code(id)} is ready`, `/employee/jobs/${id}`);
  await notify(`client:${r.clientId}`, `${code(id)}: ${names} assigned to your request`, `/client/requests/${id}`);
  return done({ message: `Assigned and notified ${emps.length} employee${emps.length > 1 ? 's' : ''}.${queued ? ' The job is in the queue and starts when the team is free.' : ''}` });
}

/** Answers an engineer who asked for leave before this job. Approving takes them off the job, which goes back to the office's "to assign" list. */
export async function answerLeave(id: number, employeeId: string, approve: boolean): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const r = await loadRequest(id);
  if (!r || !['assigned', 'accepted'].includes(r.status)) return fail('This job has changed, so the request can no longer be answered.');
  const mine = and(eq(s.assignments.requestId, id), eq(s.assignments.employeeId, String(employeeId)), eq(s.assignments.leaveState, 'asked'));
  const [e] = await db.select({ id: s.employees.id, name: s.employees.name }).from(s.employees).where(eq(s.employees.id, String(employeeId)));
  const [row] = !e ? [] : approve ? await db.delete(s.assignments).where(mine).returning({ id: s.assignments.requestId })
    : await db.update(s.assignments).set({ leaveState: 'refused' }).where(mine).returning({ id: s.assignments.requestId });
  if (!row) return fail('This has already been answered.');
  if (!approve) {
    await notify(`emp:${e.id}`, `The office could not approve your leave. Please go on with ${code(id)}.`, `/employee/jobs/${id}`);
    return done({ message: `Refused. ${e.name} has been told.` });
  }
  await db.update(s.employees).set({ status: 'leave' }).where(eq(s.employees.id, e.id));
  await setStatus(id, 'review', a.name, `${e.name} is not available. Someone else will be assigned.`); // the client reads this too, so no reason here
  await runQueue(); // teammates can take their next job meanwhile
  await notify(`emp:${e.id}`, 'Your leave is approved. Press "On leave" at the top when you are back.', '/employee');
  const later = await db.select({ id: s.requests.id }).from(s.assignments).innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id)).where(and(eq(s.assignments.employeeId, e.id), eq(s.requests.status, 'assigned')));
  return done({ message: `${e.name} is on leave. Now assign someone else.${later.length ? ` Also waiting for them: ${later.map(x => code(x.id)).join(', ')}.` : ''}` });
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
    await runQueue();
  } else return fail('That change is not possible now.');
  return done({ message: 'Updated' });
}

export async function addEmployee(fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const name = str(fd, 'name');
  const email = str(fd, 'email').toLowerCase(), phone = str(fd, 'phone');
  const wrong = nameError(name) || emailError(email) || (phone && phoneError(phone));
  if (wrong) return fail(wrong);
  const cert = str(fd, 'cert'), certExp = str(fd, 'certExp');
  if (certExp && (!/^\d{4}-\d{2}-\d{2}$/.test(certExp) || isNaN(+new Date(certExp)))) return fail('Please choose a valid date for the certificate.');
  if (certExp && certExp < dateInput(new Date())) return fail('“Valid until” cannot be before today.');
  const [exists] = await db.select({ id: s.employees.id }).from(s.employees).where(eq(s.employees.email, email));
  if (exists) return fail('An employee with this email already exists.');
  const photo = await readPhoto(fd);
  if (photo && 'error' in photo) return fail(photo.error);
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  if (givenPasswordError(pw.password)) return fail(givenPasswordError(pw.password));
  const id = `e${Date.now().toString(36)}`;
  const passwordHash = await bcrypt.hash(pw.password, 10);
  await db.insert(s.employees).values({ id, name, email, passwordHash, trade: str(fd, 'trade'), skills: [str(fd, 'skill')], city: str(fd, 'city'), phone: phone || '—', experience: Number(fd.get('experience')) || 1 });
  if (cert) await db.insert(s.certificates).values({ employeeId: id, name: cert, expiresAt: certExp ? new Date(certExp) : new Date(Date.now() + 365 * 864e5) });
  if (photo) await setPhoto(id, photo);
  return done({ message: `${name} added — they can sign in with ${email}` });
}

/** Admin sets a new password for an engineer and signs them out everywhere. */
export async function resetEmployeePassword(employeeId: string, fd: FormData): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const pw = checkNewPassword(fd);
  if ('error' in pw) return fail(pw.error);
  if (givenPasswordError(pw.password)) return fail(givenPasswordError(pw.password));
  const [e] = await db.select({ id: s.employees.id, name: s.employees.name }).from(s.employees).where(eq(s.employees.id, employeeId));
  if (!e) return fail('This employee no longer exists.');
  await db.update(s.employees).set({ passwordHash: await bcrypt.hash(pw.password, 10) }).where(eq(s.employees.id, e.id));
  await db.delete(s.sessions).where(and(eq(s.sessions.role, 'employee'), eq(s.sessions.userId, e.id)));
  return done({ message: `New password set for ${e.name}` });
}

/** Deletes an engineer. Someone who has worked on requests, or read their chats, leaves only their name, so those jobs, reports and chats stay complete. */
export async function deleteEmployee(employeeId: string): Promise<Result> {
  const a = await admin(); if (!a) return fail('Please sign in again.');
  const gone = await db.transaction(async tx => {
    const [e] = await tx.select().from(s.employees).where(and(eq(s.employees.id, String(employeeId)), ne(s.employees.status, 'removed'))).for('update'); // nobody can assign them meanwhile
    if (!e) return 'This employee no longer exists.';
    const keep = keepEmployee(e.name, (await unfinishedJobs(e.id, tx)).map(r => r.id));
    if (keep) return keep;
    const [[jobs], [reports], [reads]] = [await tx.select({ n: count() }).from(s.assignments).where(eq(s.assignments.employeeId, e.id)), await tx.select({ n: count() }).from(s.reports).where(eq(s.reports.employeeId, e.id)), await tx.select({ n: count() }).from(s.messageReads).where(eq(s.messageReads.reader, `emp:${e.id}`))];
    await tx.delete(s.sessions).where(and(eq(s.sessions.role, 'employee'), eq(s.sessions.userId, e.id)));
    await tx.delete(s.passwordResets).where(and(eq(s.passwordResets.role, 'employee'), eq(s.passwordResets.userId, e.id)));
    await tx.delete(s.notifications).where(eq(s.notifications.to, `emp:${e.id}`));
    await tx.delete(s.chatBlocks).where(eq(s.chatBlocks.person, `emp:${e.id}`));
    await tx.delete(s.certificates).where(eq(s.certificates.employeeId, e.id));
    if (jobs.n || reports.n || reads.n) await tx.update(s.employees).set({ status: 'removed', email: `deleted-${e.id}`, passwordHash: '', phone: '—', photo: null, skills: [] }).where(eq(s.employees.id, e.id));
    else await tx.delete(s.employees).where(eq(s.employees.id, e.id));
    return e;
  });
  if (typeof gone === 'string') return fail(gone);
  await dropImage(gone.photo);
  return done({ message: `${gone.name} deleted` });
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

/** Before a job from the queue starts, the engineer can ask the office for leave. The job stands still until the office answers. */
export async function askLeave(id: number, fd: FormData): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'accepted' || !await cameFromQueue(id)) return fail('You can ask for leave only before a job from your queue starts.');
  const reason = str(fd, 'reason').slice(0, 300);
  if (reason.length < 3) return fail('Please type the reason.');
  const [row] = await db.update(s.assignments).set({ leaveState: 'asked', leaveReason: reason, leaveAskedAt: new Date() })
    .where(and(eq(s.assignments.requestId, id), eq(s.assignments.employeeId, j.e.id), isNull(s.assignments.leaveState))).returning({ id: s.assignments.requestId });
  if (!row) return fail('You have already asked for leave before this job.');
  await notify('admin', `${j.e.name} asks for leave before ${code(id)}: ${reason}`, `/admin/requests/${id}`);
  const [plant] = await db.select().from(s.plants).where(eq(s.plants.id, j.r.plantId));
  const mail = leaveAskedEmail({ name: j.e.name, trade: j.e.trade, number: code(id), service: await titleOf(j.r), site: `${plant.name}, ${plant.city}`, urgency: j.r.urgency, reason, url: `${appUrl()}/admin/requests/${id}` });
  after(() => sendMail({ to: adminInbox(), subject: `${j.e.name} asks for leave before ${code(id)}`, ...mail, replyTo: { name: j.e.name, address: j.e.email } }));
  return done({ message: 'Sent. The office will answer soon.' });
}

/** The engineer changed their mind before the office answered. */
export async function withdrawLeave(id: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  const [row] = await db.update(s.assignments).set({ leaveState: null, leaveReason: null, leaveAskedAt: null })
    .where(and(eq(s.assignments.requestId, id), eq(s.assignments.employeeId, j.e.id), eq(s.assignments.leaveState, 'asked'))).returning({ id: s.assignments.requestId });
  if (!row) return fail('The office has already answered.');
  await notify('admin', `${j.e.name} no longer needs leave and will do ${code(id)}`, `/admin/requests/${id}`);
  return done({ message: 'Your leave request is taken back' });
}

export async function resumeJob(id: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'on_hold') return fail('That step is not possible now.');
  await setStatus(id, 'in_progress', j.e.name, 'Work resumed');
  await notify('admin', `${j.e.name} resumed work on ${code(id)}`, `/admin/requests/${id}`);
  return done({ message: 'Work resumed' });
}

export async function completeSafety(id: number, checks: number): Promise<Result> {
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  // 'on_way' is a step from before the shorter workflow; a job left there can still be started
  if (j.r.status === 'assigned') return fail('This job is still in the queue. It starts when the whole team has finished its current work.');
  if (!['accepted', 'on_way'].includes(j.r.status)) return fail('This job cannot be started now.');
  if (checks < 4) return fail('Tick every safety item before starting.');
  const asked = (await getLeave(id)).find(l => l.state === 'asked');
  if (asked) return fail(`${asked.employeeId === j.e.id ? 'You have' : `${asked.name} has`} asked for leave. Please wait for the office's answer.`);
  // nobody can work on two jobs at once
  const [other] = await db.select({ id: s.requests.id, who: s.employees.id, name: s.employees.name }).from(s.assignments)
    .innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id)).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id))
    .where(and(inArray(s.assignments.employeeId, j.team.map(t => t.id)), eq(s.assignments.accepted, true), ne(s.requests.id, id), inArray(s.requests.status, ['in_progress', 'on_hold']))).limit(1);
  if (other) return fail(other.who === j.e.id ? `Please complete ${code(other.id)} first. Then you can start this job.` : `${other.name} is still working on ${code(other.id)}. You can start when it is completed.`);
  const [row] = await db.update(s.requests).set({ status: 'in_progress', safetyAt: new Date(), safetyBy: j.e.name }).where(and(eq(s.requests.id, id), inArray(s.requests.status, ['accepted', 'on_way']))).returning({ id: s.requests.id });
  if (!row) return fail('This job has just changed. Please reload the page.');
  await setStatus(id, 'in_progress', j.e.name, 'Safety checklist completed');
  await notify(`client:${j.r.clientId}`, `${j.e.name} has arrived and started work on ${code(id)}`, `/client/requests/${id}`);
  return done({ message: 'Safety checklist saved. Work started.' });
}

export async function holdJob(fd: FormData): Promise<Result> {
  const id = Number(fd.get('id'));
  const j = await myJob(id); if ('error' in j) return fail(j.error!);
  if (j.r.status !== 'in_progress') return fail('Only a job in progress can be put on hold.');
  const reason = str(fd, 'reason').slice(0, 200);
  if (!reason) return fail('Please type the reason.');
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
  await runQueue(); // the work is done, so the next job in the queue can start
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
  await notify('admin', status === 'leave' ? `${e.name} is on leave` : `${e.name} is back from leave and available`, '/admin/workforce');
  if (status === 'available') await runQueue(); // a job may have waited for this person
  return done({ message: status === 'leave' ? 'Marked on leave. No new jobs will be assigned.' : 'You are available for new jobs.' });
}
