import { validId } from '@/lib/format';
/* Read-side database queries used by server components. */
import { and, asc, count, desc, eq, inArray, isNotNull, ne, not, notInArray, notExists, notLike, type SQL, like, max, sql, lte } from 'drizzle-orm';
import { cache } from 'react';
import { db, schema as s } from '@/db';
import { BUSY, code, discountFor, QUEUE, ROLE_LABEL, type Viewer } from './format';

/** Read once per page, however many components ask. */
const loadCatalog = cache(async () => Promise.all([
  db.select().from(s.categories).orderBy(asc(s.categories.sort), asc(s.categories.name)),
  db.select().from(s.services).orderBy(asc(s.services.sort), asc(s.services.name)),
]));

/** The offer banner, switched on or not. Read once per page. */
export const getBanner = cache(async () => (await db.select().from(s.banner))[0] ?? null);

/** Categories with their services. `activeOnly` is what clients see: live services in categories that are on. */
export async function getCatalog(opts: { activeOnly?: boolean } = {}) {
  const [cats, svcs] = await loadCatalog();
  const all = cats.map(c => ({ ...c, services: svcs.filter(v => v.categoryId === c.id && (!opts.activeOnly || v.active)) }));
  return opts.activeOnly ? all.filter(c => c.active && c.services.length) : all;
}

/** A service in the shape the request form needs. */
const forForm = (c: { id: string; name: string; color: string }, v: typeof s.services.$inferSelect) =>
  ({ id: v.id, name: v.name, description: v.description, catId: c.id, catName: c.name, color: c.color, includes: v.includes, prepare: v.prepare, duration: v.duration, team: v.team, price: v.price, discount: v.discount });
export type FormService = ReturnType<typeof forForm>;

/** The catalogue as sent to a client's browser. */
export async function getClientCatalog() {
  const promo = await getBanner();
  return (await getCatalog({ activeOnly: true })).map(c => ({ id: c.id, name: c.name, description: c.description, color: c.color, services: c.services.map(v => forForm(c, { ...v, discount: discountFor(promo, v) })) }));
}

/** A service behind a fixed button (emergency, AMC quote), or undefined while it is switched off; the button then sends a custom request. */
export async function getLiveService(id: string) {
  return (await getClientCatalog()).flatMap(c => c.services).find(v => v.id === id);
}

/** Pictures, icons and colours for every service logo on the page. */
export async function getCatalogLooks() {
  const [cats, svcs] = await loadCatalog();
  return {
    categories: Object.fromEntries(cats.map(c => [c.id, { icon: c.icon, color: c.color, image: c.image }])),
    services: Object.fromEntries(svcs.filter(v => v.image !== null).map(v => [v.id, v.image])),
  };
}
export type Catalog = Awaited<ReturnType<typeof getCatalog>>;

/** Requests with client, plant, service, category and assigned team. */
export async function getRequests(where?: SQL) {
  const rows = await db.select({
    r: s.requests, client: { id: s.clients.id, name: s.clients.name, photo: s.clients.photo },
    plant: s.plants, serviceName: s.services.name, serviceCat: s.services.categoryId,
  }).from(s.requests)
    .innerJoin(s.clients, eq(s.requests.clientId, s.clients.id))
    .innerJoin(s.plants, eq(s.requests.plantId, s.plants.id))
    .leftJoin(s.services, eq(s.requests.serviceId, s.services.id))
    .where(where).orderBy(desc(s.requests.createdAt));
  if (!rows.length) return [];
  const ids = rows.map(x => x.r.id);
  const team = await db.select({ requestId: s.assignments.requestId, accepted: s.assignments.accepted, assignedAt: s.assignments.assignedAt, id: s.employees.id, name: s.employees.name, trade: s.employees.trade, photo: s.employees.photo })
    .from(s.assignments).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id)).where(inArray(s.assignments.requestId, ids));
  const firstAssigned = await db.select({ requestId: s.events.requestId, at: s.events.at }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), eq(s.events.status, 'assigned'))).orderBy(asc(s.events.at));
  const created = await db.select({ requestId: s.events.requestId, by: s.events.by }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), eq(s.events.status, 'new'))).orderBy(asc(s.events.at));
  const declines = await db.select({ requestId: s.events.requestId, by: s.events.by }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), like(s.events.note, '% declined: %')));
  // without prices: engineers read this list too
  const quotes = await db.select({ requestId: s.quotations.requestId, status: s.quotations.status, sentAt: s.quotations.sentAt, answeredAt: s.quotations.answeredAt }).from(s.quotations)
    .where(inArray(s.quotations.requestId, ids)).orderBy(asc(s.quotations.id));
  const completed = await db.select({ requestId: s.events.requestId, at: s.events.at }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), eq(s.events.status, 'completed'))).orderBy(desc(s.events.at));
  const [cats] = await loadCatalog();
  return rows.map(({ r: { price, priceDiscount: _, ...r }, client, plant, serviceName, serviceCat }) => {
    const catId = r.custom ? r.categoryId : serviceCat;
    const mine = quotes.filter(x => x.requestId === r.id);
    return {
      ...r, code: code(r.id), client, plant, priced: price !== null, // not the price itself, see above
      title: r.custom ? (r.title ?? 'Custom request') : (serviceName ?? 'Service'),
      category: cats.find(c => c.id === catId) ?? null,
      team: team.filter(t => t.requestId === r.id),
      assignedAt: firstAssigned.find(f => f.requestId === r.id)?.at ?? null,
      proposal: mine.find(x => ['sent', 'accepted'].includes(x.status)) ?? null, // the one that counts for the stages
      // how long each quotation lay with the client; a replaced one ended when the next was sent
      waits: mine.map((x, i) => ({ from: x.sentAt, to: x.answeredAt ?? mine[i + 1]?.sentAt ?? null })),
      completedAt: completed.find(c => c.requestId === r.id)?.at ?? null,
      requestedBy: created.find(c => c.requestId === r.id)?.by ?? client.name,
      declinedBy: [...new Set(declines.filter(d => d.requestId === r.id).map(d => d.by))],
    };
  });
}
export type RequestRow = Awaited<ReturnType<typeof getRequests>>[number];

export async function getRequestDetail(rawId: number | string) {
  const id = validId(rawId);
  if (id === null) return null;
  const [r] = await getRequests(eq(s.requests.id, id));
  if (!r) return null;
  const [clientFull] = await db.select().from(s.clients).where(eq(s.clients.id, r.clientId));
  const history = await db.select().from(s.events).where(eq(s.events.requestId, id)).orderBy(desc(s.events.at), desc(s.events.id));
  const msgs = await db.select().from(s.messages).where(eq(s.messages.requestId, id)).orderBy(asc(s.messages.at), asc(s.messages.id));
  const reads = await db.select({ messageId: s.messageReads.messageId, reader: s.messageReads.reader, at: s.messageReads.at, employee: s.employees.name }).from(s.messageReads)
    .innerJoin(s.messages, eq(s.messageReads.messageId, s.messages.id))
    .leftJoin(s.employees, eq(s.messageReads.reader, sql`'emp:' || ${s.employees.id}`))
    .where(eq(s.messages.requestId, id)).orderBy(asc(s.messageReads.at));
  const chatBlocked = await db.select({ person: s.chatBlocks.person, at: s.chatBlocks.at }).from(s.chatBlocks).where(eq(s.chatBlocks.requestId, id));
  const files = await db.select().from(s.attachments).where(eq(s.attachments.requestId, id)).orderBy(asc(s.attachments.id));
  const [scope] = r.serviceId ? await db.select({ includes: s.services.includes, prepare: s.services.prepare, duration: s.services.duration, team: s.services.team }).from(s.services).where(eq(s.services.id, r.serviceId)) : [];
  const [money] = await db.select({ asked: s.requests.price, askedOff: s.requests.priceDiscount, now: s.services.price, nowOff: s.services.discount }).from(s.requests).leftJoin(s.services, eq(s.requests.serviceId, s.services.id)).where(eq(s.requests.id, id));
  const quotations = await db.select().from(s.quotations).where(eq(s.quotations.requestId, id)).orderBy(desc(s.quotations.id));
  const payments = await db.select().from(s.payments).where(eq(s.payments.requestId, id)).orderBy(desc(s.payments.paidOn), desc(s.payments.id));
  const [report] = await db.select().from(s.reports).where(eq(s.reports.requestId, id));
  const teamIds = r.team.map(t => t.id);
  const teamFull = teamIds.length ? await db.select().from(s.employees).where(inArray(s.employees.id, teamIds)) : [];
  const certs = teamIds.length ? await db.select().from(s.certificates).where(inArray(s.certificates.employeeId, teamIds)) : [];
  return {
    ...r, clientFull, history, files, chatBlocked, quotations, payments, scope: scope ?? null,
    // the price the client saw, or else today's price as a start for the quotation
    price: money.asked ?? money.now, discount: money.asked !== null ? money.askedOff : money.askedOff ?? money.nowOff,
    // an engineer who no longer exists is just "Engineer", never the client
    messages: msgs.map(m => ({ ...m, reads: reads.filter(x => x.messageId === m.id).map(x => ({ reader: x.reader, at: x.at, name: x.reader === 'admin' ? ROLE_LABEL.admin : x.reader.startsWith('emp:') ? x.employee ?? ROLE_LABEL.employee : clientFull.contactName })) })),
    report: report ?? null,
    teamFull: teamFull.map(e => ({ ...e, accepted: r.team.find(t => t.id === e.id)?.accepted ?? false, certs: certs.filter(c => c.employeeId === e.id) })),
  };
}
export type RequestDetail = NonNullable<Awaited<ReturnType<typeof getRequestDetail>>>;

/** What clients did with their request forms: unfinished ones first, then the latest that were sent. */
export async function getActivity() {
  const d = s.drafts;
  return db.select({ id: d.id, kind: d.kind, title: d.title, lastStep: d.lastStep, openedAt: d.openedAt, startedAt: d.startedAt, updatedAt: d.updatedAt, completedAt: d.completedAt, resumedAt: d.resumedAt, submittedAt: d.submittedAt, requestId: d.requestId, reminders: d.reminders,
    client: s.clients.name, clientId: s.clients.id, photo: s.clients.photo, contact: s.clients.contactName, phone: s.clients.phone }).from(d).innerJoin(s.clients, eq(d.clientId, s.clients.id))
    .orderBy(sql`${d.submittedAt} is not null`, desc(d.updatedAt)).limit(100);
}
export type ActivityRow = Awaited<ReturnType<typeof getActivity>>[number];

/** Clients by the total they have paid, highest first. */
export async function getTopClients() {
  const paid = sql<number>`sum(${s.payments.amount})::float8`;
  return db.select({ id: s.clients.id, name: s.clients.name, photo: s.clients.photo, paid, payments: sql<number>`count(*)::int`, last: sql<string>`max(${s.payments.paidOn})` }).from(s.payments)
    .innerJoin(s.requests, eq(s.payments.requestId, s.requests.id)).innerJoin(s.clients, eq(s.requests.clientId, s.clients.id))
    .groupBy(s.clients.id, s.clients.name, s.clients.photo).orderBy(desc(paid), asc(s.clients.name));
}
export type TopClient = Awaited<ReturnType<typeof getTopClients>>[number];

/** Who has an emergency job that is not completed yet, working on it or waiting to. Nobody gets a second one. */
export const emergencyJobs = () => db.select({ id: s.requests.id, employeeId: s.assignments.employeeId }).from(s.assignments).innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id))
  .where(and(eq(s.requests.urgency, 'Emergency'), inArray(s.requests.status, ['assigned', ...BUSY])));

/** The engineers of a job who asked for leave. Kept apart from the request itself, because clients read that and the reason is private. */
export const getLeave = (requestId: number) => db.select({ employeeId: s.employees.id, name: s.employees.name, state: s.assignments.leaveState, reason: s.assignments.leaveReason, at: s.assignments.leaveAskedAt })
  .from(s.assignments).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id)).where(and(eq(s.assignments.requestId, requestId), isNotNull(s.assignments.leaveState)));

/** Did this job wait in the queue before it became ready? Only then can the engineer ask for leave. */
export async function cameFromQueue(requestId: number) {
  const [last] = await db.select({ status: s.events.status, by: s.events.by }).from(s.events)
    .where(and(eq(s.events.requestId, requestId), inArray(s.events.status, ['assigned', 'accepted']))).orderBy(desc(s.events.id)).limit(1);
  return last?.status === 'accepted' && last.by === QUEUE;
}

/** The requests an engineer is on that are not finished yet: until then the office cannot delete them. */
export const unfinishedJobs = (employeeId?: string, on: Pick<typeof db, 'select'> = db) => on.select({ id: s.requests.id, employeeId: s.assignments.employeeId }).from(s.assignments).innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id))
  .where(and(notInArray(s.requests.status, ['closed', 'cancelled']), employeeId === undefined ? undefined : eq(s.assignments.employeeId, employeeId))).orderBy(asc(s.requests.id));

export async function getEmployees() {
  const emps = await db.select().from(s.employees).where(ne(s.employees.status, 'removed')).orderBy(asc(s.employees.name));
  const certs = await db.select().from(s.certificates);
  const sos = await emergencyJobs(), open = await unfinishedJobs();
  // this list is sent to the browser (assign pop-up, workforce table), so the password hash must stay behind
  return emps.map(({ passwordHash: _, ...e }) => ({ ...e, emergencies: sos.filter(x => x.employeeId === e.id).map(x => x.id), openJobs: open.filter(x => x.employeeId === e.id).map(x => x.id), certs: certs.filter(c => c.employeeId === e.id) }));
}
export type EmployeeRow = Awaited<ReturnType<typeof getEmployees>>[number];

/** Leaves out the messages sent after this person was blocked in that chat. */
export const beforeBlock = (key: string) => notExists(db.select({ x: sql`1` }).from(s.chatBlocks)
  .where(and(eq(s.chatBlocks.requestId, s.messages.requestId), eq(s.chatBlocks.person, key), lte(s.chatBlocks.at, s.messages.at))));

/** Everyone blocked in a chat, newest first (admin page). */
export async function getChatBlocks() {
  const b = s.chatBlocks;
  const rows = await db.select({
    requestId: b.requestId, person: b.person, at: b.at, status: s.requests.status, company: s.clients.name,
    title: sql<string>`coalesce(${s.requests.title}, ${s.services.name}, 'Service')`,
    contact: s.clients.contactName, employee: s.employees.name, trade: s.employees.trade,
  }).from(b)
    .innerJoin(s.requests, eq(b.requestId, s.requests.id)).innerJoin(s.clients, eq(s.requests.clientId, s.clients.id))
    .leftJoin(s.services, eq(s.requests.serviceId, s.services.id))
    .leftJoin(s.employees, eq(b.person, sql`'emp:' || ${s.employees.id}`))
    .orderBy(desc(b.at));
  return rows.map(({ contact, employee, trade, ...r }) => ({ ...r, code: code(r.requestId), role: r.person.startsWith('emp:') ? 'employee' as const : 'client' as const, name: employee ?? contact, sub: trade ?? r.company }));
}

/** The messages of the chats this person belongs to, and which of them they wrote. */
function chatScope({ role, key, name }: Viewer) {
  const m = s.messages;
  const jobs = role === 'client' ? inArray(m.requestId, db.select({ id: s.requests.id }).from(s.requests).where(eq(s.requests.clientId, key.slice(7))))
    : role === 'employee' ? inArray(m.requestId, db.select({ id: s.assignments.requestId }).from(s.assignments).where(eq(s.assignments.employeeId, key.slice(4))))
    : undefined;
  return { scope: and(jobs, beforeBlock(key)), mine: and(eq(m.role, role), role === 'employee' ? eq(m.fromName, name) : undefined)! };
}

/** The newest notification and the newest message from someone else (0 when there is none). Emergencies have their own alarm, so they are left out. */
export async function getNewest(me: Viewer) {
  const { scope, mine } = chatScope(me), n = s.notifications;
  const [[a], [b]] = await Promise.all([
    db.select({ id: max(n.id) }).from(n).where(and(eq(n.to, me.key), notLike(n.text, 'Emergency: %'))),
    db.select({ id: max(s.messages.id) }).from(s.messages).where(and(scope, not(mine))),
  ]);
  return { notification: a.id ?? 0, message: b.id ?? 0 };
}
export type Newest = Awaited<ReturnType<typeof getNewest>>;

/** Conversations (one per job) for the Messages menu, newest first, with the number of unread messages in each. */
export async function getChats(me: Viewer) {
  const m = s.messages, { key } = me, { scope, mine } = chatScope(me);
  const unread = await db.select({ requestId: m.requestId, n: count() }).from(m)
    .where(and(scope, not(mine), notExists(db.select({ x: sql`1` }).from(s.messageReads).where(and(eq(s.messageReads.messageId, m.id), eq(s.messageReads.reader, key))))))
    .groupBy(m.requestId);
  const last = await db.selectDistinctOn([m.requestId], {
    requestId: m.requestId, from: m.fromName, text: sql<string>`left(${m.text}, 120)`, at: m.at, mine: sql<boolean>`(${mine})`,
    seen: sql<boolean>`exists (select 1 from ${s.messageReads} where ${s.messageReads.messageId} = ${m.id})`,
    title: sql<string>`coalesce(${s.requests.title}, ${s.services.name}, 'Service')`, client: s.clients.name,
  }).from(m)
    .innerJoin(s.requests, eq(m.requestId, s.requests.id)).innerJoin(s.clients, eq(s.requests.clientId, s.clients.id)).leftJoin(s.services, eq(s.requests.serviceId, s.services.id))
    .where(scope).orderBy(m.requestId, desc(m.at), desc(m.id));
  return last.map(c => ({ ...c, code: code(c.requestId), unread: unread.find(u => u.requestId === c.requestId)?.n ?? 0 }))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .filter((c, i) => i < 30 || c.unread); // recent chats, and older ones only while unread
}
export type ChatRow = Awaited<ReturnType<typeof getChats>>[number];

export async function getNotifications(to: string) {
  // messages have their own menu; rows written before that change stay out of the bell
  return db.select().from(s.notifications).where(and(eq(s.notifications.to, to), notLike(s.notifications.text, 'New message on __-%'), notLike(s.notifications.text, 'Message from % on __-%'))).orderBy(desc(s.notifications.at)).limit(15);
}
