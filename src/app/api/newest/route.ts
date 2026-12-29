/* The newest notification and message of the signed-in person, so an open page knows when to play a tone. */
import { after } from 'next/server';
import { runReminders } from '@/lib/drafts';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { viewerOf, type Viewer } from '@/lib/format';
import { getNewest } from '@/lib/queries';

export async function GET(req: Request) {
  const role = new URL(req.url).searchParams.get('role');
  let me: Viewer | null = null;
  if (role === 'admin') { const a = await currentAdmin(); me = a && viewerOf(role, a); }
  else if (role === 'client') { const c = await currentClient(); me = c && viewerOf(role, { id: c.id, name: c.contactName }); }
  else if (role === 'employee') { const e = await currentEmployee(); me = e && viewerOf(role, e); }
  if (!me) return new Response(null, { status: 401 });
  after(runReminders); // every open portal asks here every few seconds, so due reminders go out without a clock of their own
  return Response.json(await getNewest(me), { headers: { 'Cache-Control': 'private, no-store' } });
}
