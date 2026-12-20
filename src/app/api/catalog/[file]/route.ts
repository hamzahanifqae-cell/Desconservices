/* Serves uploaded category and service pictures to anyone signed in. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { currentAdmin, currentClient, currentEmployee } from '@/lib/auth';
import { UPLOAD_DIR } from '@/lib/mutate';

const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const ext = /^catalog-[0-9a-f]{24}\.(jpg|png|webp)$/.exec(file)?.[1]; // only catalogue pictures, never other uploads
  if (!ext) return new Response('Not found', { status: 404 });
  if (!(await currentAdmin()) && !(await currentClient()) && !(await currentEmployee())) return new Response('Not allowed', { status: 403 });
  const data = await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, file)).catch(() => null);
  if (!data) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': MIME[ext], 'Content-Disposition': 'inline', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
}
