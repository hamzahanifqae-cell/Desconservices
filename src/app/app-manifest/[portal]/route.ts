import { isPortal, portalManifest } from '@/lib/app-info';

export async function GET(_req: Request, ctx: { params: Promise<{ portal: string }> }) {
  const { portal } = await ctx.params;
  if (!isPortal(portal)) return new Response('Not found', { status: 404 });
  return Response.json(portalManifest(portal), { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
}
