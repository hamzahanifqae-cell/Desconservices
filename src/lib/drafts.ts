/* Unfinished requests on the server: saving, finishing, reminding the client and telling the office. */
import { and, asc, eq, isNull, lt, ne, sql } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { COMPLETE_STEP, DRAFT_STEPS, isDraftId, type Draft } from './draft-steps';
import { reminderEmail } from './email-templates';
import { code, fmtDT } from './format';
import { appUrl, sendMail } from './mail';
import { runQueue } from './mutate';
import { noInbox } from './validate';

const d = s.drafts;
const open = isNull(d.submittedAt);
export const ACTIVITY_LINK = '/admin/clients?tab=activity';

export const getDrafts = (clientId: string): Promise<Draft[]> => db.select({ id: d.id, kind: d.kind, title: d.title, fields: d.fields, updatedAt: d.updatedAt }).from(d)
  .where(and(eq(d.clientId, clientId), open)).orderBy(asc(d.startedAt));

/** Rewrites the office's alert about a draft, so the bell never shows an old state. */
async function updateAlert(alertId: number | null, text: string, link = ACTIVITY_LINK) {
  if (alertId) await db.update(s.notifications).set({ text, link }).where(eq(s.notifications.id, alertId));
}

type Client = { id: string; name: string; openedAt: Date | null };
/** Saves what the client has typed so far. `last` is the field they changed last; without fields it only notes that they came back. */
export async function saveDraft(c: Client, body: Record<string, unknown>) {
  const { id, kind } = body;
  if (!isDraftId(id) || typeof kind !== 'string') return false;
  const now = new Date();
  const [old] = await db.select().from(d).where(eq(d.id, id));
  if (old && (old.clientId !== c.id || old.submittedAt)) return true; // already sent: a late save changes nothing
  if (!body.fields) {
    if (!old) return true;
    await db.update(d).set({ updatedAt: now, resumedAt: now }).where(and(eq(d.id, id), open));
    await updateAlert(old.alertId, `${c.name} is working on a request again: ${old.title}`);
    return true;
  }
  const typed = body.fields as Record<string, unknown>;
  const fields = Object.fromEntries(Object.keys(DRAFT_STEPS).filter(k => typeof typed[k] === 'string').map(k => [k, (typed[k] as string).slice(0, 5000)]));
  const base = kind.replace(/:sos$/, '');
  let title = fields.title?.trim().slice(0, 120) || 'Custom request';
  if (!['custom', 'custom-amc'].includes(base)) {
    const [sv] = await db.select({ name: s.services.name }).from(s.services).where(eq(s.services.id, base));
    if (!sv) return false;
    title = sv.name;
  }
  const complete = body.complete === true;
  const set = { fields, title, updatedAt: now, completedAt: complete ? old?.completedAt ?? now : null, lastStep: complete ? COMPLETE_STEP : DRAFT_STEPS[String(body.last)] ?? old?.lastStep ?? 'Started the form' };
  if (old) await db.update(d).set(set).where(and(eq(d.id, id), open));
  else await db.transaction(async tx => {
    await tx.delete(d).where(and(eq(d.clientId, c.id), eq(d.kind, kind), ne(d.id, id), open));
    await tx.insert(d).values({ id, clientId: c.id, kind, openedAt: c.openedAt, startedAt: now, ...set }).onConflictDoNothing();
  });
  return true;
}

const resumeLink = (id: string) => `/client/resume/${id}`;
/** Takes the reminders out of the client's bell once there is nothing left to finish. */
const clearReminders = (id: string) => db.delete(s.notifications).where(eq(s.notifications.link, resumeLink(id)));

export async function deleteDraft(c: Client, id: unknown) {
  if (!isDraftId(id)) return;
  const [x] = await db.delete(d).where(and(eq(d.id, id), eq(d.clientId, c.id), open)).returning();
  if (!x) return;
  await clearReminders(id);
  await updateAlert(x.alertId, `${c.name} deleted the unfinished request: ${x.title}`);
}

/** The request was sent: its draft stops here. Written even when no draft was saved yet, so a save that arrives late cannot bring one back. */
export async function finishDraft(c: Client, id: string, requestId: number, title: string) {
  if (!isDraftId(id)) return;
  const now = new Date(), end = { submittedAt: now, updatedAt: now, requestId, title, fields: {}, lastStep: 'Sent the request', completedAt: sql`coalesce(${d.completedAt}, ${now.toISOString()}::timestamptz)` };
  const [row] = await db.insert(d).values({ id, clientId: c.id, kind: 'sent', openedAt: c.openedAt, startedAt: now, ...end, completedAt: now })
    .onConflictDoUpdate({ target: d.id, set: end, setWhere: and(eq(d.clientId, c.id), open) }).returning({ alertId: d.alertId });
  if (!row) return;
  await clearReminders(id);
  await updateAlert(row.alertId, `${c.name} finished and sent ${code(requestId)}: ${title}`, `/admin/requests/${requestId}`);
}

const MIN = 60_000;
/** How long after the last activity the reminders go out: at most three. An emergency gets its first one, and the office its alert, sooner. */
const REMIND = [60, 24 * 60, 72 * 60], SOON = 10, ALERT = 30, KEEP_DAYS = 30;

let last = 0;
/** Sends what is due. Called often (every open portal, and a cron job); does the work at most once a minute. */
export async function runReminders() {
  if (Date.now() - last < MIN) return;
  last = Date.now();
  await runQueue().catch(e => console.error('Queue:', (e as Error).message)); // normally nothing to do: catches a job that was left waiting
  try {
    const now = Date.now();
    const expired = await db.delete(d).where(and(open, lt(d.updatedAt, new Date(now - KEEP_DAYS * 24 * 60 * MIN)))).returning({ id: d.id, title: d.title, alertId: d.alertId });
    for (const x of expired) { await clearReminders(x.id); await updateAlert(x.alertId, `An unfinished request was not continued for ${KEEP_DAYS} days and was removed: ${x.title}`); }
    const rows = await db.select({ d, client: s.clients.name, contact: s.clients.contactName, email: s.clients.email }).from(d)
      .innerJoin(s.clients, eq(d.clientId, s.clients.id)).where(and(open, isNull(s.clients.blockedAt), lt(d.updatedAt, new Date(now - SOON * MIN))));
    for (const { d: x, client, contact, email } of rows) {
      const idle = (now - +x.updatedAt) / MIN, sos = x.kind.endsWith(':sos');
      const still = and(eq(d.id, x.id), open, eq(d.updatedAt, x.updatedAt)); // not if the client came back a moment ago
      if (!x.alertId && idle >= (sos ? SOON : ALERT)) await db.transaction(async tx => {
        const [n] = await tx.insert(s.notifications).values({ to: 'admin', link: ACTIVITY_LINK, text: `${client} has not finished ${sos ? 'an emergency request' : 'a request'}: ${x.title}. Last step: ${x.lastStep}, ${fmtDT(x.updatedAt)}` }).returning({ id: s.notifications.id });
        const [mine] = await tx.update(d).set({ alertId: n.id }).where(and(still, isNull(d.alertId))).returning({ id: d.id });
        if (!mine) await tx.delete(s.notifications).where(eq(s.notifications.id, n.id)); // another copy of the app was first
      });
      if (x.reminders >= REMIND.length || idle < (sos && !x.reminders ? SOON : REMIND[x.reminders])) continue;
      const [mine] = await db.update(d).set({ reminders: x.reminders + 1 }).where(and(still, eq(d.reminders, x.reminders))).returning({ id: d.id });
      if (!mine) continue;
      const link = resumeLink(x.id);
      await clearReminders(x.id); // only the newest one stays in the bell
      await db.insert(s.notifications).values({ to: `client:${x.clientId}`, text: `Your request is not sent yet: ${x.title}. Continue where you left off.`, link });
      if (!noInbox(email)) await sendMail({ to: email, subject: `Finish your request: ${x.title}`, ...reminderEmail({ contactName: contact, service: x.title, saved: fmtDT(x.updatedAt), url: `${appUrl()}${link}` }) });
    }
  } catch (e) { console.error('[reminders]', e instanceof Error ? e.message : e); }
}
