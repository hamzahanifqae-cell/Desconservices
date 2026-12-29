/* For a cron job: sends the reminders that are due, also while nobody has a portal open. It takes no input and works at most once a minute, so it needs no password. */
import { after } from 'next/server';
import { runReminders } from '@/lib/drafts';

export const dynamic = 'force-dynamic';
export function GET() {
  after(runReminders);
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
