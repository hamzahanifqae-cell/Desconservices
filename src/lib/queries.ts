import { validId } from '@/lib/format';
/* Read-side database queries used by server components. */
import { and, asc, desc, eq, inArray, type SQL, like } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { code } from './format';

export async function getCatalog(opts: { activeOnly?: boolean } = {}) {
  const cats = await db.select().from(s.categories).orderBy(asc(s.categories.sort));
  const svcs = await db.select().from(s.services).orderBy(asc(s.services.sort), asc(s.services.name));
  return cats.map(c => ({ ...c, services: svcs.filter(v => v.categoryId === c.id && (!opts.activeOnly || v.active)) }));
}
export type Catalog = Awaited<ReturnType<typeof getCatalog>>;

/** Requests with client, plant, service, category and assigned team. */
export async function getRequests(where?: SQL) {
  const rows = await db.select({
    r: s.requests, client: { id: s.clients.id, name: s.clients.name },
    plant: s.plants, serviceName: s.services.name, serviceCat: s.services.categoryId,
  }).from(s.requests)
    .innerJoin(s.clients, eq(s.requests.clientId, s.clients.id))
    .innerJoin(s.plants, eq(s.requests.plantId, s.plants.id))
    .leftJoin(s.services, eq(s.requests.serviceId, s.services.id))
    .where(where).orderBy(desc(s.requests.createdAt));
  if (!rows.length) return [];
  const ids = rows.map(x => x.r.id);
  const team = await db.select({ requestId: s.assignments.requestId, accepted: s.assignments.accepted, assignedAt: s.assignments.assignedAt, id: s.employees.id, name: s.employees.name, trade: s.employees.trade })
    .from(s.assignments).innerJoin(s.employees, eq(s.assignments.employeeId, s.employees.id)).where(inArray(s.assignments.requestId, ids));
  const firstAssigned = await db.select({ requestId: s.events.requestId, at: s.events.at }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), eq(s.events.status, 'assigned'))).orderBy(asc(s.events.at));
  const created = await db.select({ requestId: s.events.requestId, by: s.events.by }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), eq(s.events.status, 'new'))).orderBy(asc(s.events.at));
  const declines = await db.select({ requestId: s.events.requestId, by: s.events.by }).from(s.events)
    .where(and(inArray(s.events.requestId, ids), like(s.events.note, '% declined: %')));
  const cats = await db.select().from(s.categories);
  return rows.map(({ r, client, plant, serviceName, serviceCat }) => {
    const catId = r.custom ? r.categoryId : serviceCat;
    return {
      ...r, code: code(r.id), client, plant,
      title: r.custom ? (r.title ?? 'Custom request') : (serviceName ?? 'Service'),
      category: cats.find(c => c.id === catId) ?? null,
      team: team.filter(t => t.requestId === r.id),
      assignedAt: firstAssigned.find(f => f.requestId === r.id)?.at ?? null,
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
  const msgs = await db.select().from(s.messages).where(eq(s.messages.requestId, id)).orderBy(asc(s.messages.at));
  const files = await db.select().from(s.attachments).where(eq(s.attachments.requestId, id)).orderBy(asc(s.attachments.id));
  const [report] = await db.select().from(s.reports).where(eq(s.reports.requestId, id));
  const teamIds = r.team.map(t => t.id);
  const teamFull = teamIds.length ? await db.select().from(s.employees).where(inArray(s.employees.id, teamIds)) : [];
  const certs = teamIds.length ? await db.select().from(s.certificates).where(inArray(s.certificates.employeeId, teamIds)) : [];
  return {
    ...r, clientFull, history, messages: msgs, files, report: report ?? null,
    teamFull: teamFull.map(e => ({ ...e, accepted: r.team.find(t => t.id === e.id)?.accepted ?? false, certs: certs.filter(c => c.employeeId === e.id) })),
  };
}
export type RequestDetail = NonNullable<Awaited<ReturnType<typeof getRequestDetail>>>;

export async function getEmployees() {
  const emps = await db.select().from(s.employees).orderBy(asc(s.employees.name));
  const certs = await db.select().from(s.certificates);
  // never send password hashes to the browser (this list feeds client components)
  return emps.map(({ passwordHash: _ph, ...e }) => ({ ...e, certs: certs.filter(c => c.employeeId === e.id) }));
}
export type EmployeeRow = Awaited<ReturnType<typeof getEmployees>>[number];

export async function getNotifications(to: string) {
  return db.select().from(s.notifications).where(eq(s.notifications.to, to)).orderBy(desc(s.notifications.at)).limit(15);
}
