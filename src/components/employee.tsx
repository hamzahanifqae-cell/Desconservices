/* Employee-portal helpers shared by several pages. */
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { cameFromQueue, getRequests } from '@/lib/queries';
import { BUSY, fmtDate, queueOrder } from '@/lib/format';
import { NextJobPopup } from './next-job';

/** Everything an engineer is on: `current` is the job to finish first, `queue` the jobs that start after it, next one first. */
export async function myJobs(empId: string) {
  const ids = (await db.select({ id: s.assignments.requestId }).from(s.assignments).where(inArray(s.assignments.employeeId, [empId]))).map(x => x.id);
  const all = ids.length ? await getRequests(inArray(s.requests.id, ids)) : [];
  const since = (r: (typeof all)[number]) => ({ id: r.id, urgency: r.urgency, since: Math.min(...r.team.map(t => +t.assignedAt)) });
  return {
    all,
    current: all.find(r => ['on_way', 'in_progress', 'on_hold'].includes(r.status)) ?? all.find(r => BUSY.includes(r.status)),
    queue: all.filter(r => r.status === 'assigned').sort((a, b) => queueOrder(since(a), since(b))),
  };
}

/** Shows the pop-up when a job has just left this engineer's queue and is not started yet. */
export async function NextJob({ empId }: { empId: string }) {
  const [row] = await db.select({ id: s.requests.id }).from(s.assignments).innerJoin(s.requests, eq(s.assignments.requestId, s.requests.id))
    .where(and(eq(s.assignments.employeeId, empId), eq(s.requests.status, 'accepted'), isNull(s.assignments.leaveState))).orderBy(desc(s.requests.id)).limit(1);
  if (!row || !await cameFromQueue(row.id)) return null;
  const [r] = await getRequests(eq(s.requests.id, row.id));
  return r ? <NextJobPopup key={r.id} job={{ id: r.id, code: r.code, title: r.title, client: r.client.name, place: `${r.plant.name}, ${r.plant.city}`, date: fmtDate(r.preferredDate), urgency: r.urgency, serviceId: r.serviceId, catId: r.category?.id, color: r.category?.color }} /> : null;
}
