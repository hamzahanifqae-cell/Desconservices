/* Presentational building blocks (no hooks — usable in server and client components). */
import { ServiceLogo } from './service-logos';
import type { ReactNode } from 'react';
import { STATUS, STEP_LABELS, stepIndex, progressPct, avatarColor, initials, sla, fmtDate, daysUntil, fmtTime, ago, SLA_HOURS } from '@/lib/format';

export const Avatar = ({ name, size = '' }: { name: string; size?: '' | 'sm' | 'lg' }) => (
  <span className={`avatar ${size}`} style={{ background: avatarColor(name) }}>{initials(name)}</span>
);
export const Stars = ({ value }: { value: number }) => {
  const n = Math.round(value);
  return <span className="stars">{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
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
  return <Chip cls={v.cls} icon={v.icon}>{v.text}</Chip>;
}
/** Response clock with a slim bar showing how much of the time limit is used (unassigned requests only). */
export function SlaClock(r: Parameters<typeof sla>[0]) {
  const v = sla(r);
  if (!v) return <span className="text-muted small">—</span>;
  const target = SLA_HOURS[r.urgency] ?? 72;
  const used = r.assignedAt ? null : Math.min(100, Math.max(0, ((Date.now() - new Date(r.createdAt).getTime()) / 36e5 / target) * 100));
  return (
    <div className={`sla-clock sla-${v.cls}`}>
      <Chip cls={v.cls} icon={v.icon}>{v.text}</Chip>
      {used !== null && <div className="sla-bar" title={`${Math.round(used)}% of the ${target} h limit used`}><span style={{ width: `${used}%` }} /></div>}
    </div>
  );
}

/** Client company with an initials tile. */
export function ClientCell({ name, sub, icon = 'bi-geo-alt' }: { name: string; sub: string; icon?: string }) {
  return (
    <div className="client-cell">
      <span className="client-tile" style={{ ['--c' as string]: avatarColor(name) }}>{initials(name)}</span>
      <div className="min-w-0"><div className="client-name">{name}</div><div className="client-sub"><i className={`bi ${icon}`} />{sub}</div></div>
    </div>
  );
}

export const MiniProgress = ({ status }: { status: string }) => (
  <div className="mini-progress"><div style={{ width: `${progressPct(status)}%` }} /></div>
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
        <defs><linearGradient id="vxg" x1="0" x2="1"><stop offset="0" stopColor="#9e95f5" /><stop offset="1" stopColor="#7367f0" /></linearGradient></defs>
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

/** Decorative page background shared by sign-in, 404 and claim pages: purple band, turning rings, drifting industrial icons, dot patches. */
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

export function Stepper({ status }: { status: string }) {
  if (status === 'cancelled') return <div className="alert alert-danger py-2 mb-0">This request was cancelled.</div>;
  const idx = stepIndex(status);
  const closed = status === 'closed';
  return (
    <>
      <div className="stepper">
        {STEP_LABELS.map((l, i) => {
          const done = i < idx || closed;
          return <div key={l} className={`s ${done ? 'done' : i === idx ? 'now' : ''}`}><div className="b">{done ? <i className="bi bi-check" /> : i + 1}</div><span className="l">{l}</span></div>;
        })}
      </div>
      {status === 'on_hold' && <div className="alert alert-warning py-2 mt-3 mb-0 small"><i className="bi bi-pause-circle" /> Job is on hold. See the activity log for the reason.</div>}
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

/** Request title cell with trade icon. */
export function RequestCell({ href, title, code, serviceId, categoryId, color, custom }: { href: string; title: string; code: string; serviceId?: string | null; categoryId?: string | null; icon?: string; color?: string; custom?: boolean }) {
  return (
    <div className="req-cell">
      <ServiceLogo serviceId={serviceId} categoryId={categoryId} color={color ?? '#7367f0'} size={40} className="req-logo" />
      <div className="min-w-0"><a href={href} className="req-title">{title}</a>{custom && <span className="chip warn ms-1">Custom</span>}<div className="req-code">{code}</div></div>
    </div>
  );
}

/** Header card for a single job (Velzon "ticket details" style). */
export function JobHero({ title, code, serviceId, categoryId, color, meta, badges, back, right }: {
  title: ReactNode; code: string; serviceId?: string | null; categoryId?: string | null; icon?: string; color?: string; meta: [string, ReactNode][]; badges: ReactNode; back: { href: string; label: string }; right?: ReactNode;
}) {
  return (
    <div className="card job-hero mb-3"><div className="card-body d-flex flex-wrap gap-3 align-items-center">
      <ServiceLogo serviceId={serviceId} categoryId={categoryId} color={color ?? '#7367f0'} size={64} className="job-hero-logo" />
      <div className="flex-grow-1" style={{ minWidth: 240 }}>
        <div className="small fw-semibold text-muted mb-1">{code}</div>
        <h4 className="mb-2">{title}</h4>
        <div className="job-meta">{meta.map(([i, v], n) => <span key={n}><i className={`bi ${i}`} />{v}</span>)}</div>
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">{badges}</div>
      </div>
      <div className="d-flex gap-2 align-self-start">{right}<a href={back.href} className="btn btn-light btn-sm"><i className="bi bi-arrow-left" />{back.label}</a></div>
    </div></div>
  );
}

export const Brand = ({ dark = false }: { dark?: boolean }) => (
  <span className="brand" style={dark ? { color: 'var(--ff-ink)' } : undefined}>
    <span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span>Descon<b>services</b></span>
  </span>
);
