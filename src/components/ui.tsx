/* Presentational building blocks (no hooks — usable in server and client components). */
import Link from 'next/link';
import { BackLink } from './back';
import { ServiceLogo } from './service-logos';
import type { ReactNode } from 'react';
import { code, codeSearchText, OPEN, STATUS, stages, progressPct, type StageOf, avatarColor, initials, sla, fmtDate, fmtDayMonth, fmtDT, daysUntil, fmtTime, ago, SLA_HOURS, clockHours, priceAfter, rupees } from '@/lib/format';

/** A person's picture, or their initials when there is none (they also show if the picture fails to load). */
export const Avatar = ({ name, photo, size = '' }: { name: string; photo?: string | null; size?: '' | 'sm' | 'lg' }) => (
  <span className={`avatar ${size}`} style={{ ['--c' as string]: avatarColor(name) }}>{initials(name)}{photo && <img src={photo} alt="" />}</span>
);
const holds = (text: string, q: string) => !!q.trim() && text.toLowerCase().includes(q.trim().toLowerCase());
/** Text with the searched words marked, so it is clear why a result was found. */
export function Hit({ text, q }: { text: string; q: string | string[] }) {
  const words = [q].flat().map(w => w.trim()).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return text;
  // odd pieces are the matches; one <span> around them keeps the spaces inside flex rows
  return <span>{text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((t, i) => (i % 2 ? <mark key={i} className="hit">{t}</mark> : t))}</span>;
}
/** On phones clients read "Equipment Shutdown" where a laptop says "Breakdown". */
const onPhone = (t: string) => t.replace(/emergency breakdown|\ba breakdown/gi, 'Equipment Shutdown').replace(/breakdown/gi, 'Equipment Shutdown');
export function Breakdown({ text, q = '' }: { text: string; q?: string }) {
  if (!/breakdown/i.test(text)) return <Hit text={text} q={q} />;
  return <><span className="d-lg-none"><Hit text={onPhone(text)} q={q} /></span><span className="d-none d-lg-inline"><Hit text={text} q={q} /></span></>;
}
/** What a service costs: its price (the old one crossed out above it when there is a discount), or "Price on request" while the office has not set one. */
export const Price = ({ value, discount }: { value: number | null; discount: number | null }) => (value
  ? <span className="svc-price">{discount && <><small><s><span className="visually-hidden">old price </span>{rupees(value)}</s></small> </>}<b>{rupees(priceAfter(value, discount))}</b>{discount && <> <span className="svc-off">{discount}% off</span></>}</span> : <span className="svc-price ask">Price on request{discount && <> <span className="svc-off">{discount}% off</span></>}</span>);
/** A request number; marked whole when it was typed another way, e.g. "ds1004". */
export const HitCode = ({ id, q }: { id: number; q: string }) => <Hit text={code(id)} q={holds(code(id), q) || !holds(codeSearchText(id, q), q) ? q : code(id)} />;
/** An extra line for a match in something the list does not normally show. */
export const FoundIn = ({ icon, label, text, q }: { icon: string; label?: string; text: string; q: string }) => (
  holds(text, q) ? <div className="found-in"><i className={`bi ${icon}`} /><span>{label && `${label}: `}<Hit text={text} q={q} /></span></div> : null
);
/** The person to name first: the one who was searched for, otherwise the first of the team. */
export const leadOf = <T extends { name: string }>(team: T[], q: string) => team.find(t => holds(t.name, q)) ?? team[0];
export const Stars = ({ value }: { value: number }) => {
  const n = Math.round(value);
  return <span className="stars">{n ? '★' : '☆'}<span className="stars-rest">{'★'.repeat(Math.max(0, n - 1))}{'☆'.repeat(n ? 5 - n : 4)}</span></span>;
};
export const Chip = ({ cls = '', icon, children }: { cls?: string; icon?: string; children: ReactNode }) => (
  <span className={`chip ${cls}`}>{icon && <i className={`bi ${icon}`} />}{children}</span>
);
export const StatusBadge = ({ status }: { status: string }) => <span className={`st st-${status}`}>{STATUS[status] ?? status}</span>;
export const Urgency = ({ u }: { u: string }) => (
  <span className={`urg urg-${u}`}>
    <i className={`bi ${u === 'Emergency' ? 'bi-exclamation-octagon-fill' : u === 'Urgent' ? 'bi-lightning-fill' : 'bi-dash-circle'} me-1`} />{u}
  </span>
);
export function SlaChip(r: Parameters<typeof sla>[0]) {
  const v = sla(r);
  if (!v) return <span className="text-muted small">—</span>;
  return <span title={v.title}><Chip cls={v.cls} icon={v.icon}>{v.text}</Chip></span>;
}
/** Response clock with a slim bar showing how much of the time limit is used (unassigned requests only). */
export function SlaClock(r: Parameters<typeof sla>[0]) {
  const v = sla(r);
  if (!v) return <span className="text-muted small">—</span>;
  const target = SLA_HOURS[r.urgency] ?? 72;
  const used = r.assignedAt ? null : Math.min(100, Math.max(0, (clockHours(r) / target) * 100));
  return (
    <div className={`sla-clock sla-${v.cls || 'paused'}`} title={v.title}>
      <Chip cls={v.cls} icon={v.icon}>{v.text}</Chip>
      {used !== null && <div className="sla-bar" title={`${Math.round(used)}% of the ${target} h limit used`}><span style={{ width: `${used}%` }} /></div>}
    </div>
  );
}

export const ClientTile = ({ name, photo }: { name: string; photo?: string | null }) => (
  <span className="client-tile" style={{ ['--c' as string]: avatarColor(name) }}>{initials(name)}{photo && <img src={photo} alt="" />}</span>
);

/** Client company with its picture or initials. */
export function ClientCell({ name, photo, sub, icon = 'bi-geo-alt', q = '' }: { name: string; photo?: string | null; sub: string; icon?: string; q?: string }) {
  return (
    <div className="client-cell">
      <ClientTile name={name} photo={photo} />
      <div className="min-w-0"><div className="client-name"><Hit text={name} q={q} /></div><div className="client-sub"><i className={`bi ${icon}`} /><Hit text={sub} q={q} /></div></div>
    </div>
  );
}

export const MiniProgress = ({ r }: { r: StageOf }) => (
  <div className="mini-progress"><div style={{ width: `${progressPct(r)}%` }} /></div>
);

/** Stars and score, or a "New" tag for someone with no finished jobs (their stored rating is only a starting default). */
export function RatingText({ rating, jobs }: { rating: number; jobs: number }) {
  if (!jobs) return <span className="chip info">New · no ratings yet</span>;
  return <><Stars value={rating} /> {rating.toFixed(1)}</>;
}

/** Vuexy "Support Tracker"-style gauge: a 240° ring of ticks that light up to the value, one after another. */
export function RadialGauge({ value, label }: { value: number; label: string }) {
  const N = 36, start = -210, sweep = 240, lit = Math.round((Math.max(0, Math.min(100, value)) / 100) * N);
  return (
    <div className="vx-gauge">
      <svg viewBox="0 0 200 170" role="img" aria-label={`${label}: ${value}%`}>
        <defs><linearGradient id="vxg" x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--primary-light)' }} /><stop offset="1" style={{ stopColor: 'var(--primary)' }} /></linearGradient></defs>
        {Array.from({ length: N }, (_, k) => {
          const a = ((start + (sweep * k) / (N - 1)) * Math.PI) / 180;
          const x1 = 100 + Math.cos(a) * 62, y1 = 100 + Math.sin(a) * 62, x2 = 100 + Math.cos(a) * 82, y2 = 100 + Math.sin(a) * 82;
          return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} className={k < lit ? 'on' : ''} style={{ animationDelay: `${0.3 + k * 0.025}s` }} />;
        })}
      </svg>
      <div className="vx-gauge-val"><span className="vx-gauge-label">{label}</span><b>{value}%</b></div>
    </div>
  );
}

/** Decorative page background shared by the sign-in, forgot-password and 404 pages: blue band, turning rings, drifting industrial icons, dot patches. */
const BG_ICONS: [string, string][] = [['bi-gear-wide-connected', 'i1'], ['bi-wrench-adjustable', 'i2'], ['bi-lightning-charge-fill', 'i3'], ['bi-tools', 'i4'], ['bi-cpu', 'i5'], ['bi-shield-check', 'i6'], ['bi-gear-fill', 'i7'], ['bi-plug-fill', 'i8']];
export function AuthBackground() {
  return (
    <div className="vx-auth-bg" aria-hidden="true">
      <div className="vx-bg-band" />
      <span className="vx-bg-ring g1" /><span className="vx-bg-ring g2" /><span className="vx-bg-ring g3" />
      <span className="vx-bg-dots d1" /><span className="vx-bg-dots d2" />
      {BG_ICONS.map(([ic, k]) => <i key={k} className={`bi ${ic} vx-bg-ic ${k}`} />)}
    </div>
  );
}

export function Stepper({ r }: { r: StageOf }) {
  if (r.status === 'cancelled') return <div className="alert alert-danger py-2 mb-0">This request was cancelled.</div>;
  return (
    <>
      <div className="stepper">
        {stages(r).map(({ label, state, at, note }, i) => (
          <div key={label} className={`s ${state}`}><div className="b">{state === 'done' ? <i className="bi bi-check-lg" /> : state === 'skipped' ? <i className="bi bi-dash" /> : i + 1}</div><span className="l">{label}</span>
            {at ? <time className="t" dateTime={new Date(at).toISOString()} title={`${label}: ${fmtDT(at)}`}><span>{fmtDayMonth(at)}</span> <span>{fmtTime(at)}</span></time> : note && <span className="t">{note}</span>}</div>
        ))}
      </div>
      {r.status === 'on_hold' && <div className="alert alert-warning py-2 mt-3 mb-0 small"><i className="bi bi-pause-circle" /> Job is on hold. See the activity log for the reason.</div>}
    </>
  );
}

export function CertChip({ expiresAt }: { expiresAt: Date | string }) {
  const d = daysUntil(expiresAt);
  return <Chip cls={d < 0 ? 'bad' : d <= 30 ? 'warn' : 'good'}>{d < 0 ? `Expired ${fmtDate(expiresAt)}` : `Valid to ${fmtDate(expiresAt)}`}</Chip>;
}

export const Card = ({ title, right, children, body = true, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; body?: boolean; className?: string }) => (
  <div className={`card ${className}`}>
    {title && <div className="card-header d-flex justify-content-between align-items-center gap-2">{title}{right}</div>}
    {body ? <div className="card-body">{children}</div> : children}
  </div>
);

export const EmptyRow = ({ cols, text, icon = 'bi-inbox' }: { cols: number; text: string; icon?: string }) => (
  <tr><td colSpan={cols}><div className="empty-state"><i className={`bi ${icon}`} />{text}</div></td></tr>
);

/** "Received" cell: when and by whom a client sent the request. */
export function ReceivedCell({ at, by }: { at: Date | string; by?: string }) {
  return (
    <div className="received">
      <div className="received-date">{fmtDate(at)} <span className="received-at">{fmtTime(at)}</span></div>
      <div className="received-time">{ago(at)}{by && <> · <span className="received-by">{by}</span></>}</div>
    </div>
  );
}

/** One request as a phone-sized row: the whole row opens it; `children` holds extra lines and buttons. */
export function RequestItem({ href, title, sub, serviceId, categoryId, color, status, urgency, tags, children }: {
  href: string; title: ReactNode; sub: ReactNode; serviceId?: string | null; categoryId?: string | null; color?: string; status: string; urgency: string; tags?: ReactNode; children?: ReactNode;
}) {
  return (
    <li className={`app-item ${OPEN.includes(status) ? `urg-row-${urgency}` : ''}`}>
      <ServiceLogo serviceId={serviceId} categoryId={categoryId} color={color ?? 'var(--primary)'} size={44} className="req-logo" />
      <div className="app-item-main">
        <Link href={href} className="app-item-title">{title}</Link>
        <div className="app-item-sub">{sub}</div>
        <div className="app-item-tags"><StatusBadge status={status} />{urgency !== 'Normal' && !['completed', 'closed', 'cancelled'].includes(status) && <Urgency u={urgency} />}{tags}</div>
        {children}
      </div>
      <i className="bi bi-chevron-right app-item-go" />
    </li>
  );
}

/** Request title cell with trade icon. */
export function RequestCell({ href, title, code, serviceId, categoryId, color, custom }: { href: string; title: ReactNode; code: ReactNode; serviceId?: string | null; categoryId?: string | null; icon?: string; color?: string; custom?: boolean }) {
  return (
    <div className="req-cell">
      <ServiceLogo serviceId={serviceId} categoryId={categoryId} color={color ?? 'var(--primary)'} size={40} className="req-logo" />
      <div className="min-w-0"><Link href={href} className="req-title">{title}</Link>{custom && <span className="chip warn ms-1">Custom</span>}<div className="req-code">{code}</div></div>
    </div>
  );
}

/** Header card for a single job (Velzon "ticket details" style). */
export function JobHero({ title, code, serviceId, categoryId, color, meta, badges, back, right }: {
  title: ReactNode; code: string; serviceId?: string | null; categoryId?: string | null; icon?: string; color?: string; meta: [string, ReactNode][]; badges: ReactNode; back: { href: string; label: string }; right?: ReactNode;
}) {
  return (
    <div className="card job-hero mb-3"><div className="card-body d-flex flex-wrap gap-3 align-items-center">
      <ServiceLogo serviceId={serviceId} categoryId={categoryId} color={color ?? 'var(--primary)'} size={64} className="job-hero-logo" />
      <div className="flex-grow-1" style={{ minWidth: 240 }}>
        <div className="small fw-semibold text-muted mb-1">{code}</div>
        <h4 className="mb-2">{title}</h4>
        <div className="job-meta">{meta.map(([i, v], n) => <span key={n}><i className={`bi ${i}`} />{v}</span>)}</div>
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">{badges}</div>
      </div>
      <div className="d-flex gap-2 align-self-start">{right}<BackLink href={back.href} className="btn btn-light btn-sm job-back"><i className="bi bi-arrow-left" />{back.label}</BackLink></div>
    </div></div>
  );
}

/** Grey placeholder shown the moment a page is opened, until its data arrives. */
export const PageSkeleton = () => (
  <div className="skel" role="status" aria-label="Loading">
    <div className="skel-hero" />
    {Array.from({ length: 4 }, (_, i) => <div key={i} className="skel-row"><span /><div><i /><i /></div></div>)}
  </div>
);

/** The Desconservices logo and name. Place inside a link with className="brand". */
export const Brand = () => (
  <>
    <span className="brand-mark"><img src="/brand/logo.png" alt="" width={512} height={512} /></span>
    <span className="brand-text">Descon<b>services</b></span>
  </>
);

/** A tick box (or a round option) drawn by the app. Phone browsers with their own dark mode wash out the standard box, so its tick could not be seen. */
export const Tick = ({ type = 'checkbox', ...p }: Omit<React.ComponentProps<'input'>, 'type' | 'className'> & { type?: 'checkbox' | 'radio' }) => (
  <span className="tick"><input type={type} {...p} /><span aria-hidden="true"><i className={`bi ${type === 'radio' ? 'bi-circle-fill' : 'bi-check-lg'}`} /></span></span>
);

/* ---------- form labels: every field says whether it must be filled in ---------- */
export const Req = () => <span className="lbl-req" title="Required" aria-hidden="true"> *</span>;
export const Opt = () => <span className="lbl-opt"> (optional)</span>;
