/* Emergency requests that no admin has acknowledged yet. The admin portal asks for them every few seconds, so this stays one small query. */
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';

const find = () => db.select({
  id: s.requests.id, at: s.requests.emergencyAt, status: s.requests.status, client: s.clients.name,
  service: sql<string>`coalesce(${s.requests.title}, ${s.services.name}, 'Service')`,
}).from(s.requests)
  .innerJoin(s.clients, eq(s.requests.clientId, s.clients.id)).leftJoin(s.services, eq(s.requests.serviceId, s.services.id))
  .where(and(isNotNull(s.requests.emergencyAt), isNull(s.requests.emergencySeenAt))).orderBy(asc(s.requests.emergencyAt));
export type Emergency = Omit<Awaited<ReturnType<typeof find>>[number], 'at'> & { at: string };

export async function GET() {
  if (!await currentAdmin()) return new Response(null, { status: 401 });
  return Response.json(await find(), { headers: { 'Cache-Control': 'private, no-store' } });
}
