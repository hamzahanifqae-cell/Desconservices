/* A tiny answer the app uses to tell whether it can reach the server. */
export const dynamic = 'force-dynamic';
export const GET = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
