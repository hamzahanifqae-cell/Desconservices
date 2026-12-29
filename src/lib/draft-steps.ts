/* Unfinished requests: which fields are kept, and what each is called (safe for server and browser code). */
export type Draft = { id: string; kind: string; title: string; fields: Record<string, string>; updatedAt: Date | string };

/** The kept fields, and the step the office sees while the client is at that field. Files and accepted terms are never kept. */
export const DRAFT_STEPS: Record<string, string> = {
  plantId: 'Choosing the plant', newCity: 'Adding a new site', newSite: 'Adding a new site', newAddress: 'Adding a new site',
  title: 'Naming the job', category: 'Choosing the trade', contractMonths: 'Choosing the contract duration', date: 'Choosing the date',
  urgency: 'Choosing how urgent', description: 'Describing the work', people: 'Choosing the number of people',
};
export const COMPLETE_STEP = 'Form filled in, not sent';
/** One unfinished request is kept per kind of form. The emergency button has its own, so it can never open as a normal request. */
export const draftKind = (f: { serviceId?: string; amc?: boolean; emergency?: boolean }) => `${f.serviceId || (f.amc ? 'custom-amc' : 'custom')}${f.emergency ? ':sos' : ''}`;
export const isDraftId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
/** Without activity for this long, a form counts as left. */
export const LEFT_AFTER = 10 * 60_000;
export function draftState(d: { submittedAt: Date | null; resumedAt: Date | null; updatedAt: Date; reminders: number }): { text: string; cls: 'good' | 'info' | 'warn' } {
  if (d.submittedAt) return { text: 'Sent', cls: 'good' };
  if (Date.now() - +d.updatedAt < LEFT_AFTER) return { text: d.resumedAt ? 'Resumed, filling in now' : 'Filling in now', cls: 'info' };
  return { text: 'Not finished', cls: 'warn' };
}
