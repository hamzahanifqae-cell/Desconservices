/* Serves an employee's picture to the office, the employee, teammates on a shared job, and clients they are assigned to. */
import { and, eq, inArray } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { photoResponse } from '@/lib/mutate';

async function maySee(employeeId: string) {
  if (await currentAdmin()) return true;
  const jobs = db.select({ id: s.assignments.requestId }).from(s.assignments).where(eq(s.assignments.employeeId, employeeId));
  const me = await currentEmployee();
  if (me) {
    if (me.id === employeeId) return true;
    const shared = await db.select({ id: s.assignments.requestId }).from(s.assignments).where(and(eq(s.assignments.employeeId, me.id), inArray(s.assignments.requestId, jobs))).limit(1);
    if (shared.length) return true;
  }
  const c = await currentClient();
  if (!c) return false;
  return (await db.select({ id: s.requests.id }).from(s.requests).where(and(eq(s.requests.clientId, c.id), inArray(s.requests.id, jobs))).limit(1)).length > 0;
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await maySee(id))) return new Response('Not allowed', { status: 403 });
  const [e] = await db.select({ photo: s.employees.photo }).from(s.employees).where(eq(s.employees.id, id));
  return photoResponse(e?.photo);
}
