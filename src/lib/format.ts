/* Shared, framework-free helpers (safe in server and client components). */

export type Role = 'admin' | 'client' | 'employee';
export const ROLE_LABEL: Record<string, string> = { admin: 'Office', client: 'Client', employee: 'Engineer' };
/** The signed-in person in a chat. `key` is also the address used for notifications; the office shares one inbox. */
export type Viewer = { role: Role; key: string; name: string };
export const viewerOf = (role: Role, u: { id: string | number; name: string }): Viewer =>
  ({ role, name: u.name, key: role === 'admin' ? 'admin' : `${role === 'client' ? 'client' : 'emp'}:${u.id}` });
export type Urgency = 'Normal' | 'Urgent' | 'Emergency';

export const STATUS: Record<string, string> = {
  new: 'New', review: 'Under review', assigned: 'In queue', accepted: 'Assigned', on_way: 'On the way',
  in_progress: 'In progress', on_hold: 'On hold', completed: 'Completed', closed: 'Closed', cancelled: 'Cancelled',
};
// Chart colours per status
export const STATUS_COLOR: Record<string, string> = { new: '#00bad1', review: '#8f85f3', assigned: '#2b7cc0', accepted: '#5cafff', on_way: '#00d4ec', in_progress: '#ff9f43', on_hold: '#ea5455', completed: '#28c76f', closed: '#808390', cancelled: '#ff4c51' };
export const OPEN = ['new', 'review', 'assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'];
/** A job its team is busy with. Until it is completed, other jobs of the same people wait in the queue ('assigned'). */
export const BUSY = ['accepted', 'on_way', 'in_progress', 'on_hold'];
/** Who the activity log names when a job leaves the queue by itself. */
export const QUEUE = 'Desconservices';
/** An engineer's waiting jobs in the order they start: emergencies first, then the oldest. */
export const queueOrder = (a: { id: number; urgency: string; since: number }, b: { id: number; urgency: string; since: number }) =>
  Number(b.urgency === 'Emergency') - Number(a.urgency === 'Emergency') || a.since - b.since || a.id - b.id;
/** The office can choose or change the team until the work starts. */
export const ASSIGNABLE = ['new', 'review', 'assigned', 'accepted'];
export const ACTIVE_WORK = ['assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'];
/** The limit of the response clock. An urgent request is promised "in 2–3 days", so its clock runs out after 3. */
export const SLA_HOURS: Record<string, number> = { Emergency: 24, Urgent: 72, Normal: 72 };
/** The same promise in words, as clients read it: "assigned …". A normal request gets no promise. */
export const TARGET: Record<string, string> = { Emergency: 'within 24 hours', Urgent: 'in 2\u2060–\u20603 days' };
/** Most pressing first. */
export const byUrgency = (a: { urgency: string }, b: { urgency: string }) => URGENCIES.indexOf(a.urgency) - URGENCIES.indexOf(b.urgency);
const URGENCIES = ['Emergency', 'Urgent', 'Normal'];
export const EMP_STATUS: Record<string, [string, 'good' | 'warn' | 'bad']> = { available: ['Available', 'good'], on_job: ['On a job', 'warn'], leave: ['On leave', 'bad'] };
/** Why an engineer cannot be deleted now, or '' when they can. */
export const keepEmployee = (name: string, openJobs: number[]) => (openJobs.length ? `${name} is still on ${openJobs.slice(0, 3).map(code).join(', ')}${openJobs.length > 3 ? ` and ${openJobs.length - 3} more` : ''}. Assign someone else or finish the work first.` : '');
/** Pakistan's main industrial cities and estates, A–Z (used wherever a city is chosen). */
/** Engineer job titles offered when adding an employee (works even when nobody has been added yet). */
export const TRADES = [
  'Civil Engineer', 'Electrical Engineer', 'Electrician', 'Fitter / Millwright', 'HSE Officer', 'HVAC Technician',
  'Instrument Technician', 'Instrumentation Engineer', 'Mechanical Engineer', 'NDT Inspector', 'Pipe Fitter',
  'Project Engineer', 'Welder',
];

export const CITIES = [
  'Attock', 'Bahawalpur', 'Chakwal', 'Daharki', 'Dera Ghazi Khan', 'Faisalabad', 'Gadoon Amazai', 'Gujranwala', 'Gujrat', 'Gwadar',
  'Haripur (Hattar)', 'Hub', 'Hyderabad', 'Islamabad', 'Jhelum', 'Karachi', 'Kasur', 'Khanewal', 'Kotri', 'Lahore', 'Mardan',
  'Mirpur (AJK)', 'Multan', 'Muzaffargarh', 'Nooriabad', 'Nowshera', 'Okara', 'Peshawar', 'Quetta', 'Rahim Yar Khan', 'Rawalpindi',
  'Sahiwal', 'Sargodha', 'Sheikhupura', 'Sialkot', 'Sukkur', 'Wah Cantt',
];

/** Request reference shown everywhere, e.g. DS-1004 (Desconservices). Old FF- codes still search fine. */
export const CODE_PREFIX = 'DS';
export const code = (id: number) => `${CODE_PREFIX}-${id}`;
/** Money: whole Pakistani rupees. */
export const MAX_PRICE = 1_000_000_000;
export const rupees = (n: number) => `Rs ${n.toLocaleString('en-US')}`;
export const PAY_METHODS = ['Bank transfer', 'Cash', 'Cheque', 'Online payment'];
export const quoteCode = (id: number) => `QT-${id}`;
export const quoteTotal = (q: { amount: number; discount: number }) => q.amount - q.discount;
/** A service price after its discount in percent. */
export const priceAfter = (price: number, discount: number | null) => Math.max(1, price - Math.round(price * (discount ?? 0) / 100));
/** Where a service has its own discount and the banner gives another one, the office chooses which counts. */
export type Choice = 'own' | 'banner';
export const isChoice = (v: unknown): v is Choice => v === 'own' || v === 'banner';
export type Promo = { active: boolean; each: boolean; percent: number | null; discounts: Record<string, number>; choices: Record<string, Choice> } | null;
/** The discount the banner gives a service, while it is on. */
export const promoFor = (b: Promo, serviceId: string) => (!b?.active ? null : b.each ? b.discounts[serviceId] ?? null : b.percent);
/** Two different discounts for one service, so the office has to choose. */
export const clash = (own: number | null, promo: number | null) => !!own && !!promo && own !== promo;
/** The one that counts: the only one there is, or the chosen one. Before anyone has chosen, the bigger one. */
export const pickDiscount = (own: number | null, promo: number | null, choice?: Choice) =>
  (clash(own, promo) && choice ? (choice === 'own' ? own : promo) : Math.max(own ?? 0, promo ?? 0) || null);
/** The discount clients get on a service. The saved prices never change. */
export const discountFor = (b: Promo, v: { id: string; discount: number | null }) => pickDiscount(v.discount, promoFor(b, v.id), b?.choices[v.id]);
const topDiscount = (list: (number | null)[]) => Math.max(0, ...list.map(x => x ?? 0)) || null;
/** The percent on the banner: flat with one discount for every service, "up to" when services have different ones. `discount` is the one clients get. */
export const offerPercent = (b: { each: boolean; percent: number | null; discounts: Record<string, number> }, services: { id: string; discount: number | null }[]) => (b.each
  ? { upTo: new Set(services.map(v => b.discounts[v.id] ?? 0)).size > 1, percent: topDiscount(services.map(v => (b.discounts[v.id] ? v.discount : null))) }
  : { upTo: false, percent: b.percent });
/** What a client saw as the price, to notice when it changes while their form is open. */
export const priceTag = (price: number | null, discount: number | null) => (price === null ? (discount ? `-${discount}%` : '') : String(priceAfter(price, discount)));
/** What the client has agreed to pay: the accepted quotation, or else the price of the service when they asked for it. Null while nothing is agreed or a quotation waits for their answer. */
export const agreedTotal = (r: { price: number | null; discount: number | null }, quotes: { status: string; amount: number; discount: number }[]) => {
  const q = quotes.find(x => ['sent', 'accepted'].includes(x.status));
  return q ? (q.status === 'accepted' ? quoteTotal(q) : null) : r.price === null ? null : priceAfter(r.price, r.discount);
};
/** Text to search request codes in: the current code plus the old FactoryFix one (FF-1004). */
// the other ways to write a number count only once a digit is typed, otherwise the letter F alone would find everything
export const codeSearchText = (id: number, q: string) => (/\d/.test(q) ? `${code(id)} ${CODE_PREFIX}${id} FF-${id} FF${id}` : code(id));
export function parseCode(v: string): number | null {
  const m = v.trim().toUpperCase().match(/^(?:(?:DS|FF)-?)?(\d{1,7})$/);
  return m ? Number(m[1]) : null;
}

/** Activity log entries that are not a job status. */
export const EVENTS: Record<string, string> = { ...STATUS, assigned: 'Assigned', accepted: 'Ready to start', edit_asked: 'Asked to edit', edit_allowed: 'Edit allowed', edit_refused: 'Edit refused', edited: 'Request edited', emergency_seen: 'Emergency seen by the office', quote_sent: 'Quotation sent', quote_accepted: 'Quotation accepted', quote_declined: 'Quotation declined', payment_added: 'Payment recorded', payment_removed: 'Payment removed' };
/** A client can change a request (with the office's permission) only while nobody is assigned to it. */
export const canEdit = (status: string, team: unknown[]) => ['new', 'review'].includes(status) && !team.length;

/** The three stages of a work order. The finer job status (assigned, in progress…) is shown as a badge next to it. */
export const STAGES = ['Request', 'Proposal acceptance', 'Work completion'];
export type StageOf = { status: string; priced: boolean; createdAt: Date | string; proposal: { status: string; answeredAt: Date | string | null } | null; completedAt: Date | string | null };
/** How far a work order is. The second stage is skipped by a job that started without an accepted quotation, and by a service with a price unless a quotation was sent. */
export function stages(r: StageOf): { label: string; state: 'done' | 'now' | 'skipped' | 'next'; at?: Date | string | null; note?: string }[] {
  const agreed = r.proposal?.status === 'accepted', finished = ['completed', 'closed'].includes(r.status);
  const started = finished || ['on_way', 'in_progress', 'on_hold'].includes(r.status) || (r.priced && !r.proposal);
  return [
    { label: STAGES[0], state: 'done', at: r.createdAt },
    agreed ? { label: STAGES[1], state: 'done', at: r.proposal!.answeredAt } : started ? { label: STAGES[1], state: 'skipped', note: 'Not needed' }
      : { label: STAGES[1], state: 'now', note: r.proposal?.status === 'sent' ? 'Waiting for the client' : 'Waiting for a quotation' },
    { label: STAGES[2], state: finished ? 'done' : agreed || started ? 'now' : 'next', at: finished ? r.completedAt : null },
  ];
}
/** Why nobody can be assigned yet, or null when it is fine: the client must accept a quotation first, except in an emergency or when the service had a price. A quotation that was sent anyway must be answered. */
export const assignHold = (r: { urgency: string; priced: boolean; proposal: { status: string } | null }): 'quote' | 'answer' | null =>
  (r.urgency === 'Emergency' || r.proposal?.status === 'accepted' ? null : r.proposal ? 'answer' : r.priced ? null : 'quote');
export const progressPct = (r: StageOf) => (r.status === 'cancelled' ? 0 : Math.round(stages(r).filter(x => ['done', 'skipped'].includes(x.state)).length / STAGES.length * 100));

const d = (v: Date | string) => (v instanceof Date ? v : new Date(v));
// Plants and staff are in Pakistan; without a fixed zone, pages would show the web server's local time.
const timeZone = 'Asia/Karachi';
export const fmtDate = (v: Date | string) => d(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone });
export const fmtTime = (v: Date | string) => d(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone });
export const fmtDT = (v: Date | string) => d(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone });
export const fmtDayMonth = (v: Date | string) => d(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone });
/** The service behind “Ask for an AMC quote”: its form also asks how long the contract should run. */
export const AMC_SERVICE = 'maint-amc';
export const isAmc = (r: { serviceId: string | null; contractMonths: number | null }) => r.serviceId === AMC_SERVICE || r.contractMonths !== null;
export const CONTRACT_MONTHS = [3, 12, 24, 36, 60];
export const contractPeriod = (months: number) => (months % 12 ? `${months} months` : `${months / 12} ${months === 12 ? 'year' : 'years'}`);
/** The contract's last day, e.g. 1 Jan 2027 for one year ends on 31 Dec 2027. */
export function contractEnd(start: Date | string, months: number) {
  const end = new Date(`${dateInput(d(start))}T00:00:00Z`);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + months);
  // 30 Nov plus three months has no 30 Feb: it ends on the last day of February
  end.setUTCDate(end.getUTCDate() === day ? day - 1 : 0);
  return end;
}
/** YYYY-MM-DD for a date field. */
export const dateInput = (v: Date) => v.toLocaleDateString('en-CA', { timeZone });
/** The `max` of a date field: without it the browser lets people type a year of 6 digits. */
export const LAST_DAY = '9999-12-31';
/** The day the promised hours run out, e.g. tomorrow for an emergency. */
export const dueDay = (urgency: string, from = new Date()) => dateInput(new Date(+from + (SLA_HOURS[urgency] ?? 72) * 36e5));
/** "Today", "Yesterday" or the date, for grouping messages. */
export function fmtDay(v: Date | string) {
  const day = fmtDate(v);
  return day === fmtDate(new Date()) ? 'Today' : day === fmtDate(new Date(Date.now() - 864e5)) ? 'Yesterday' : day;
}
export function ago(v: Date | string) {
  const m = Math.round((Date.now() - d(v).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}
export const daysUntil = (v: Date | string) => Math.ceil((d(v).getTime() - Date.now()) / 864e5);
export const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export const COLORS = ['#01549b', '#11703a', '#9a4b00', '#0b6b7d', '#1f69aa', '#b3372f', '#a8324a', '#0f2f52'];
export const initials = (n: string) => n.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
export const avatarColor = (n: string) => COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

/** Address of an employee's picture. The random file name is in the address, so a new picture is never hidden by a cached old one. */
export const photoUrl = (e: { id: string; photo: string | null }) => (e.photo ? `/api/employees/${e.id}/photo?v=${e.photo.replace(/^.*-|\.\w+$/g, '')}` : null);
export const clientPhoto = (c: { id: string; photo: string | null }) => (c.photo ? `/api/clients/${c.id}/photo?v=${c.photo.replace(/^.*-|\.\w+$/g, '')}` : null);

export type Cert = { name: string; expiresAt: Date | string };
export function certState(certs: Cert[]): { cls: 'good' | 'warn' | 'bad'; text: string } {
  if (!certs.length) return { cls: 'warn', text: 'No certificates' };
  const dmin = Math.min(...certs.map(c => daysUntil(c.expiresAt)));
  if (dmin < 0) return { cls: 'bad', text: 'Certificate expired' };
  if (dmin <= 30) return { cls: 'warn', text: `Expires in ${dmin}d` };
  return { cls: 'good', text: 'Valid' };
}

/** When the response clock started: at the request, or later when it was turned into an emergency. */
export const clockStart = (r: { createdAt: Date | string; emergencyAt?: Date | string | null }) => d(r.emergencyAt ?? r.createdAt).getTime();
/** What the response clock needs to know. `waits` are the times a quotation lay with the client (`to` is null while it still does). */
type Clock = { urgency: string; createdAt: Date | string; emergencyAt?: Date | string | null; assignedAt?: Date | string | null; waits: { from: Date | string; to: Date | string | null }[] };
/** The clock stands still while the client decides. Not in an emergency: people can be sent then without an accepted quotation. */
const pauses = (r: Clock) => (r.urgency === 'Emergency' ? [] : r.waits);
/** Hours the office has used, until it assigned someone or until now. */
export function clockHours(r: Clock) {
  const start = clockStart(r), end = r.assignedAt ? +d(r.assignedAt) : Date.now();
  const waited = pauses(r).reduce((sum, w) => sum + Math.max(0, Math.min(end, w.to ? +d(w.to) : end) - Math.max(start, +d(w.from))), 0);
  return (end - start - waited) / 36e5;
}
/** Response clock: how long the office has to assign the request. */
export function sla(r: Clock & { status: string }) {
  const target = SLA_HOURS[r.urgency] ?? 72;
  if (r.status === 'cancelled') return null;
  const used = clockHours(r);
  if (r.assignedAt) return used <= target ? { cls: 'good' as const, text: 'Met', icon: 'bi-check2' } : { cls: 'bad' as const, text: 'Missed', icon: 'bi-x' };
  const left = target - used;
  if (left < 0) return { cls: 'bad' as const, text: `Overdue ${Math.ceil(-left)}h`, icon: 'bi-alarm' };
  const text = `${left < 1 ? Math.round(left * 60) + 'm' : Math.floor(left) + 'h'} left`;
  if (pauses(r).some(w => !w.to)) return { cls: '' as const, text: `Paused · ${text}`, icon: 'bi-pause-circle', title: 'Paused while the client decides on the quotation' };
  return { cls: left < target / 3 ? 'warn' as const : 'good' as const, text, icon: 'bi-alarm' };
}
export const responseHours = (r: Clock) => (r.assignedAt ? clockHours(r) : null);

/** Ranks an employee for a request: skill, city, availability, rating, certificates. */
export function matchScore(e: { skills: string[]; city: string; status: string; rating: number; certs: Cert[] }, catId: string | null, city: string) {
  let score = 0;
  const why: [string, string][] = [];
  if (catId && e.skills.includes(catId)) { score += 40; why.push(['good', 'Right skill']); } else why.push(['bad', 'Different trade']);
  if (e.city === city) { score += 25; why.push(['good', 'Same city']); } else why.push(['warn', e.city]);
  if (e.status === 'available') { score += 20; why.push(['good', 'Free now']); } else if (e.status === 'on_job') { score += 5; why.push(['warn', 'On a job']); } else why.push(['bad', 'On leave']);
  score += Math.max(0, Math.round((e.rating - 4) * 10));
  const c = certState(e.certs);
  if (c.cls === 'bad') { score -= 30; why.push(['bad', 'Cert expired']); } else if (c.cls === 'warn') why.push(['warn', 'Cert expiring']); else { score += 5; why.push(['good', 'Certified']); }
  return { score: Math.max(0, Math.min(100, score)), why, blocked: e.status === 'leave' || c.cls === 'bad' };
}

/** A database id from a URL or form, or null when it is not a positive whole number (Postgres int range). */
export const validId = (v: unknown): number | null => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null; };
