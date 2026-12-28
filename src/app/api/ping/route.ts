/* A tiny answer the app uses to tell whether it can reach the server, and which version of the site is live. */
export const dynamic = 'force-dynamic';
export const GET = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', 'X-App-Build': process.env.APP_BUILD! } });
