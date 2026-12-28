/* Shared, framework-free helpers (safe in server and client components). */

export type Role = 'admin' | 'client' | 'employee';
export const ROLE_LABEL: Record<string, string> = { admin: 'Office', client: 'Client', employee: 'Engineer' };
/** The signed-in person in a chat. `key` is also the address used for notifications; the office shares one inbox. */
export type Viewer = { role: Role; key: string; name: string };
export const viewerOf = (role: Role, u: { id: string | number; name: string }): Viewer =>
  ({ role, name: u.name, key: role === 'admin' ? 'admin' : `${role === 'client' ? 'client' : 'emp'}:${u.id}` });
export type Urgency = 'Normal' | 'Urgent' | 'Emergency';

export const STATUS: Record<string, string> = {
  new: 'New', review: 'Under review', assigned: 'Assigned', accepted: 'Accepted', on_way: 'On the way',
  in_progress: 'In progress', on_hold: 'On hold', completed: 'Completed', closed: 'Closed', cancelled: 'Cancelled',
};
// Chart colours per status
export const STATUS_COLOR: Record<string, string> = { new: '#00bad1', review: '#8f85f3', assigned: '#2b7cc0', accepted: '#5cafff', on_way: '#00d4ec', in_progress: '#ff9f43', on_hold: '#ea5455', completed: '#28c76f', closed: '#808390', cancelled: '#ff4c51' };
export const STEPS = ['new', 'assigned', 'accepted', 'on_way', 'in_progress', 'completed', 'closed'];
export const STEP_LABELS = ['Requested', 'Assigned', 'Accepted', 'On the way', 'Working', 'Done', 'Closed'];
export const OPEN = ['new', 'review', 'assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'];
export const ACTIVE_WORK = ['assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'];
export const SLA_HOURS: Record<string, number> = { Emergency: 4, Urgent: 24, Normal: 72 };
export const EMP_STATUS: Record<string, [string, 'good' | 'warn' | 'bad']> = { available: ['Available', 'good'], on_job: ['On a job', 'warn'], leave: ['On leave', 'bad'] };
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
/** Text to search request codes in: the current code plus the old FactoryFix one (FF-1004). */
// the other ways to write a number count only once a digit is typed, otherwise the letter F alone would find everything
export const codeSearchText = (id: number, q: string) => (/\d/.test(q) ? `${code(id)} ${CODE_PREFIX}${id} FF-${id} FF${id}` : code(id));
export function parseCode(v: string): number | null {
  const m = v.trim().toUpperCase().match(/^(?:(?:DS|FF)-?)?(\d{1,7})$/);
  return m ? Number(m[1]) : null;
}

/** Activity log entries that are not a job status. */
export const EVENTS: Record<string, string> = { ...STATUS, edit_asked: 'Asked to edit', edit_allowed: 'Edit allowed', edit_refused: 'Edit refused', edited: 'Request edited' };
/** A client can change a request (with the office's permission) only while nobody is assigned to it. */
export const canEdit = (status: string, team: unknown[]) => ['new', 'review'].includes(status) && !team.length;

export function stepIndex(s: string) {
  if (s === 'review') return 0;
  if (s === 'on_hold') return 4;
  if (s === 'cancelled') return -1;
  return STEPS.indexOf(s);
}
export function progressPct(s: string) {
  const i = stepIndex(s);
  return i < 0 ? 0 : Math.round((i / (STEPS.length - 1)) * 100);
}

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
export const CONTRACT_MONTHS = [12, 24, 36, 60];
export const contractPeriod = (months: number) => `${months / 12} ${months === 12 ? 'year' : 'years'}`;
/** The contract's last day, e.g. 1 Jan 2027 for one year ends on 31 Dec 2027. */
export function contractEnd(start: Date | string, months: number) {
  const end = new Date(`${dateInput(d(start))}T00:00:00Z`);
  end.setUTCMonth(end.getUTCMonth() + months);
  end.setUTCDate(end.getUTCDate() - 1);
  return end;
}
/** YYYY-MM-DD for a date field. */
export const dateInput = (v: Date) => v.toLocaleDateString('en-CA', { timeZone });
/** The day the promised hours run out: an emergency (4 h) is today, but tomorrow when it is asked for after 8 pm. */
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

export type Cert = { name: string; expiresAt: Date | string };
export function certState(certs: Cert[]): { cls: 'good' | 'warn' | 'bad'; text: string } {
  if (!certs.length) return { cls: 'warn', text: 'No certificates' };
  const dmin = Math.min(...certs.map(c => daysUntil(c.expiresAt)));
  if (dmin < 0) return { cls: 'bad', text: 'Certificate expired' };
  if (dmin <= 30) return { cls: 'warn', text: `Expires in ${dmin}d` };
  return { cls: 'good', text: 'Valid' };
}

/** Response clock: how long the office has to assign the request. */
export function sla(r: { urgency: string; status: string; createdAt: Date | string; assignedAt?: Date | string | null }) {
  const target = SLA_HOURS[r.urgency] ?? 72;
  if (r.status === 'cancelled') return null;
  if (r.assignedAt) {
    const took = (d(r.assignedAt).getTime() - d(r.createdAt).getTime()) / 36e5;
    return took <= target ? { cls: 'good' as const, text: 'Met', icon: 'bi-check2' } : { cls: 'bad' as const, text: 'Missed', icon: 'bi-x' };
  }
  const left = target - (Date.now() - d(r.createdAt).getTime()) / 36e5;
  if (left < 0) return { cls: 'bad' as const, text: `Overdue ${Math.ceil(-left)}h`, icon: 'bi-alarm' };
  return { cls: left < target / 3 ? 'warn' as const : 'good' as const, text: `${left < 1 ? Math.round(left * 60) + 'm' : Math.floor(left) + 'h'} left`, icon: 'bi-alarm' };
}
export function responseHours(r: { createdAt: Date | string; assignedAt?: Date | string | null }) {
  return r.assignedAt ? (d(r.assignedAt).getTime() - d(r.createdAt).getTime()) / 36e5 : null;
}

/** When each step was reached, by step number. A job sent back (declined, reassigned) loses the times of the steps it has to repeat. */
export function stepTimes(createdAt: Date | string, history: { id: number; status: string; at: Date | string }[]) {
  const times: (Date | string | undefined)[] = [createdAt];
  for (const e of [...history].sort((a, b) => +d(a.at) - +d(b.at) || a.id - b.id)) {
    const i = stepIndex(e.status);
    if (i < 0) continue;
    times.length = Math.min(times.length, i + 1);
    times[i] ??= e.at; // resuming after a hold, or a second engineer accepting, keeps the first time
  }
  return times;
}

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
