/* Serves a client's picture to the office, the client, and engineers assigned to one of the client's jobs. */
import { and, eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { photoResponse } from '@/lib/mutate';

async function maySee(clientId: string) {
  if (await currentAdmin()) return true;
  if ((await currentClient())?.id === clientId) return true;
  const e = await currentEmployee();
  if (!e) return false;
  return (await db.select({ id: s.requests.id }).from(s.requests).innerJoin(s.assignments, eq(s.assignments.requestId, s.requests.id))
    .where(and(eq(s.requests.clientId, clientId), eq(s.assignments.employeeId, e.id))).limit(1)).length > 0;
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await maySee(id))) return new Response('Not allowed', { status: 403 });
  const [c] = await db.select({ photo: s.clients.photo }).from(s.clients).where(eq(s.clients.id, id));
  return photoResponse(c?.photo);
}
