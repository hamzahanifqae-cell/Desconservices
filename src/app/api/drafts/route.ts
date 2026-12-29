/* Saves a client's unfinished request while they type, and notes when they open the app. */
import { eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentClient } from '@/lib/auth';
import { deleteDraft, saveDraft } from '@/lib/drafts';

export async function POST(req: Request) {
  const c = await currentClient();
  if (!c) return new Response(null, { status: 401 });
  const text = await req.text();
  if (text.length > 60_000) return new Response(null, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { /* answered below */ }
  if (!body || typeof body !== 'object') return new Response(null, { status: 400 });
  const b = body as Record<string, unknown>;
  if (b.opened) await db.update(s.clients).set({ openedAt: new Date() }).where(eq(s.clients.id, c.id));
  else if (b.remove) await deleteDraft(c, b.remove);
  else if (!await saveDraft(c, b)) return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
