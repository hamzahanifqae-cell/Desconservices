/* Matches for the top bar while someone types. Each portal only ever finds what that person may open. */
import { eq, inArray, type SQL } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { getRequests } from '@/lib/queries';
import { findRequests, toMatch, type Matches } from '@/lib/search';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams, role = p.get('role'), q = (p.get('q') ?? '').trim().slice(0, 100);
  let where: SQL | undefined;
  if (role === 'admin') { if (!await currentAdmin()) return new Response(null, { status: 401 }); }
  else if (role === 'client') { const c = await currentClient(); if (!c) return new Response(null, { status: 401 }); where = eq(s.requests.clientId, c.id); }
  else if (role === 'employee') {
    const e = await currentEmployee(); if (!e) return new Response(null, { status: 401 });
    where = inArray(s.requests.id, db.select({ id: s.assignments.requestId }).from(s.assignments).where(eq(s.assignments.employeeId, e.id)));
  } else return new Response(null, { status: 400 });
  const found = q ? findRequests(role, await getRequests(where), q) : [];
  return Response.json({ total: found.length, items: found.slice(0, 6).map(r => toMatch(role, r)) } satisfies Matches, { headers: { 'Cache-Control': 'private, no-store' } });
}
