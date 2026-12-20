/* Serves an uploaded file to someone allowed to see its request. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { UPLOAD_DIR } from '@/lib/mutate';
import { validId } from '@/lib/format';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = validId((await ctx.params).id);
  if (id === null) return new Response('Not found', { status: 404 });
  const [f] = await db.select().from(s.attachments).where(eq(s.attachments.id, id));
  if (!f) return new Response('Not found', { status: 404 });
  const [r] = await db.select().from(s.requests).where(eq(s.requests.id, f.requestId));

  let allowed = !!(await currentAdmin());
  if (!allowed) { const c = await currentClient(); allowed = !!c && c.id === r.clientId; }
  if (!allowed) {
    const e = await currentEmployee();
    if (e) allowed = (await db.select().from(s.assignments).where(and(eq(s.assignments.requestId, r.id), eq(s.assignments.employeeId, e.id)))).length > 0;
  }
  if (!allowed) return new Response('Not allowed', { status: 403 });
  if (!f.storedName) return new Response('This is a sample file name from the demo data; no file was uploaded.', { status: 404 });

  const data = await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(f.storedName))).catch(() => null);
  if (!data) return new Response('Not found', { status: 404 });
  // the type was named by the uploader: an SVG or web page could run code here, so only plain pictures and PDFs open in the browser
  const inline = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'].includes(f.mime);
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': inline ? f.mime : 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(f.filename)}"`,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
