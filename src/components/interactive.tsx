'use client';
/* Client-side interactive components: modals, toasts, menus, live refresh, signature pad and sign-in form. */
import { createContext, useActionState, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { login, type LoginState } from '@/actions/auth';
import type { Result } from '@/actions/portal';
import { CITIES, ago, initials, parseCode, type Role } from '@/lib/format';
import { Select } from './select';
import { Avatar } from './ui';

/* ---------- toasts ---------- */
type Toast = { id: number; text: string; error?: boolean };
const ToastCtx = createContext<(text: string, error?: boolean) => void>(() => {});
/* ---------- sign-in card that flips over to the client access request form ---------- */
const FlipCtx = createContext<(v: boolean) => void>(() => {});

/** Whole sign-in card turns over (3D) to show the access-request form on its back; the back never grows past the front's size. */
export function FlipCard({ front, action }: { front: ReactNode; action: (fd: FormData) => Promise<Result> }) {
  const [flipped, setFlipped] = useState(false);
  const [turning, setTurning] = useState(false);
  const [done, setDone] = useState('');
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const backRef = useRef<HTMLDivElement>(null);
  // while the card turns, everything else on the page pauses so the rotation keeps a steady frame rate
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flip = useCallback((v: boolean) => {
    setTurning(true); setFlipped(v); setErr(''); if (v) setDone('');
    if (turnTimer.current) clearTimeout(turnTimer.current);
    turnTimer.current = setTimeout(() => setTurning(false), 900);
  }, []);
  useEffect(() => { if (flipped) { const t = setTimeout(() => backRef.current?.querySelector<HTMLInputElement>('input[name=companyName]')?.focus({ preventScroll: true }), 900); return () => clearTimeout(t); } }, [flipped]);
  return (
    <FlipCtx.Provider value={flip}>
      <div className={`vx-flip ${flipped ? 'is-flipped' : ''} ${turning ? 'is-turning' : ''}`}>
        <div className="vx-flip-inner">
          <div className="vx-face vx-face-front" aria-hidden={flipped}>{front}</div>
          <div className="vx-face vx-face-back vx-auth-card" ref={backRef} aria-hidden={!flipped}>
            <div className="vx-back-scroll">
              <div className="vx-back-head">
                <button type="button" className="btn btn-light btn-sm vx-back-btn" onClick={() => flip(false)} tabIndex={flipped ? 0 : -1}><i className="bi bi-arrow-left" /> Back</button>
                <h4 className="vx-back-title">Request client access 🏭</h4>
                <span className="auth-badge"><i className="bi bi-building-add" /> Client access</span>
              </div>
              {done ? (
                <div className="vx-back-done">
                  <span className="vx-done-ic"><i className="bi bi-check-lg" /></span>
                  <h4>Request sent!</h4>
                  <p>{done}</p>
                  <button type="button" className="btn btn-primary" onClick={() => flip(false)}><i className="bi bi-box-arrow-in-right" /> Back to sign in</button>
                </div>
              ) : (
                <form onSubmit={e => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  setErr('');
                  start(async () => {
                    const r = await action(fd);
                    if (r?.error) { setErr(r.error); backRef.current?.querySelector('.vx-back-scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
                    setDone(r?.message ?? 'Thanks — our team will review your request and email your login details.');
                  });
                }}>
                  <p className="vx-back-lead">Tell us about your company and plant location. Our team will review it and email your login details.</p>
                  {err && <div className="alert alert-danger py-2 small">{err}</div>}
                  <fieldset disabled={!flipped || pending}>
                    <div className="vx-back-section"><i className="bi bi-buildings" /> Company</div>
                    <div className="row g-2 mb-2">
                      <div className="col-md-4"><label className="form-label">Company name *</label><input className="form-control" name="companyName" required placeholder="e.g. GreenField Foods" /></div>
                      <div className="col-md-4"><label className="form-label">Industry</label><input className="form-control" name="industry" placeholder="e.g. Food processing" /></div>
                      <div className="col-md-4"><label className="form-label">Your name *</label><input className="form-control" name="contactName" required placeholder="Full name" /></div>
                      <div className="col-md-4"><label className="form-label">Your role</label><input className="form-control" name="contactRole" placeholder="e.g. Maintenance Manager" /></div>
                      <div className="col-md-4"><label className="form-label">Work email *</label><input className="form-control" type="email" name="email" required placeholder="you@company.com" /></div>
                      <div className="col-md-4"><label className="form-label">Phone *</label><input className="form-control" name="phone" required placeholder="+92 300 0000000" /></div>
                    </div>
                    <div className="vx-back-section"><i className="bi bi-geo-alt" /> Plant location</div>
                    <div className="row g-2 mb-2">
                      <div className="col-md-4"><label className="form-label">Plant name *</label><input className="form-control" name="plantName" required placeholder="e.g. Karachi Processing Plant" /></div>
                      <div className="col-md-3"><label className="form-label">City *</label><Select name="plantCity" options={CITIES.map(c => ({ value: c, label: c, icon: 'bi-geo-alt' }))} defaultValue="Karachi" /></div>
                      <div className="col-md-5"><label className="form-label">Plant address *</label><input className="form-control" name="plantAddress" required placeholder="Street, industrial area" /></div>
                      <div className="col-12"><label className="form-label">Anything else? (optional)</label><input className="form-control" name="notes" maxLength={1000} placeholder="Services you need, number of sites…" /></div>
                    </div>
                    <button className="btn btn-primary w-100 mt-2 vx-back-submit">{pending ? <><span className="spinner-border spinner-border-sm" /> Sending…</> : <>Send request <i className="bi bi-send" /></>}</button>
                  </fieldset>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </FlipCtx.Provider>
  );
}

/** Button on the front of the sign-in card that turns it over. */
export function FlipTrigger({ children, className }: { children: ReactNode; className?: string }) {
  const flip = useContext(FlipCtx);
  return <button type="button" className={className} onClick={() => flip(true)}>{children}</button>;
}

/** Vuexy "Website Analytics"-style purple banner that cycles through slides of figures. */
export type VxSlide = { title: string; sub: string; icon: string; tag?: string; link?: { href: string; label: string }; stats: { value: ReactNode; label: string; icon?: string }[] };

/** Counts a number up from 0 when it first shows (non-numbers are shown as they are). */
function CountUp({ value }: { value: ReactNode }) {
  const m = typeof value === 'number' ? { n: value, pre: '', suf: '', dec: 0 } : typeof value === 'string' ? (() => { const r = value.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/); return r ? { n: parseFloat(r[2]), pre: r[1], suf: r[3], dec: (r[2].split('.')[1] ?? '').length } : null; })() : null;
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!m) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(m.n); return; }
    let raf = 0; const st = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - st) / 900); setV(m.n * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [m?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <>{value}</>;
  return <>{m.pre}{v.toFixed(m.dec)}{m.suf}</>;
}

export function VxCarousel({ slides, seconds = 6 }: { slides: VxSlide[]; seconds?: number }) {
  const [i, setI] = useState(0);
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { if (paused) return; const t = setTimeout(() => setI(v => (v + 1) % slides.length), seconds * 1000); return () => clearTimeout(t); }, [i, tick, paused, slides.length, seconds]);
  const go = (n: number) => { setI((n + slides.length) % slides.length); setTick(t => t + 1); };
  const s = slides[i];
  return (
    <div className="card vx-banner h-100" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="vx-banner-pattern" aria-hidden="true" />
      <i className={`bi ${s.icon} vx-banner-watermark`} aria-hidden="true" key={`w${i}`} />
      <div className="vx-banner-top">
        <span className="vx-banner-tag"><span className="vx-live" />{s.tag ?? 'Live overview'}</span>
        <div className="vx-banner-nav">
          <button type="button" aria-label="Previous" onClick={() => go(i - 1)}><i className="bi bi-chevron-left" /></button>
          <div className="vx-banner-dots">{slides.map((x, n) => <button type="button" key={x.title} aria-label={x.title} className={n === i ? 'on' : ''} onClick={() => go(n)} />)}</div>
          <button type="button" aria-label="Next" onClick={() => go(i + 1)}><i className="bi bi-chevron-right" /></button>
        </div>
      </div>
      <div className="vx-banner-body" key={i}>
        <div className="vx-banner-text">
          <h5>{s.title}</h5>
          <p>{s.sub}</p>
          <div className="vx-banner-stats">{s.stats.map((st, k) => (
            <div key={st.label} className="vx-stat-tile" style={{ animationDelay: `${0.08 * k + 0.1}s` }}>
              {st.icon && <span className="vx-stat-ic"><i className={`bi ${st.icon}`} /></span>}
              <b><CountUp value={st.value} /></b>
              <span>{st.label}</span>
            </div>
          ))}</div>
          {s.link && <a href={s.link.href} className="vx-banner-link">{s.link.label} <i className="bi bi-arrow-right" /></a>}
        </div>
      </div>
      <div className="vx-banner-progress" aria-hidden="true"><span key={`${i}-${tick}`} className={paused ? 'paused' : ''} style={{ animationDuration: `${seconds}s` }} /></div>
    </div>
  );
}

/** Vuexy-style "wave" ripple: a soft circle spreads from where any button is pressed. */
export function Ripple() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onDown = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('.btn, .icon-btn, .ff-sidebar nav a');
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      const r = btn.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2;
      const wave = document.createElement('span');
      wave.className = 'vx-wave';
      wave.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      btn.appendChild(wave);
      setTimeout(() => wave.remove(), 650);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  return null;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, error = false) => {
    const id = Date.now() + Math.random();
    setItems(v => [...v, { id, text, error }]);
    setTimeout(() => setItems(v => v.filter(t => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="ff-toasts">{items.map(t => (
        <div key={t.id} className="ff-toast"><i className={`bi ${t.error ? 'bi-exclamation-circle-fill text-warning' : 'bi-check-circle-fill'}`} /><div>{t.text}</div></div>
      ))}</div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- modal ---------- */
let openModals = 0;
export function Modal({ title, onClose, size = '', children }: { title: ReactNode; onClose: () => void; size?: string; children: ReactNode }) {
  useEffect(() => {
    openModals++;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => { openModals--; if (!openModals) document.body.style.overflow = ''; window.removeEventListener('keydown', esc); };
  }, [onClose]);
  // Rendered into <body> so a transformed ancestor (e.g. a card's hover lift) can never trap the fixed overlay.
  return createPortal(
    <div className="modal ff-modal" role="dialog" aria-modal="true" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal-dialog modal-dialog-scrollable ${size}`}>
        <div className="modal-content">
          <div className="modal-header"><h5 className="modal-title fw-bold">{title}</h5><button type="button" className="btn-close" aria-label="Close" onClick={onClose} /></div>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** A button that opens a modal containing a form; the form is sent to a Server Action. */
export function ModalForm({ trigger, triggerClass = 'btn btn-primary', title, action, submitLabel = 'Save', submitClass = 'btn-primary', size = '', redirectTo, children, hideCancel }: {
  trigger: ReactNode; triggerClass?: string; title: ReactNode; action: (fd: FormData) => Promise<Result>;
  submitLabel?: ReactNode; submitClass?: string; size?: string; redirectTo?: string; children: ReactNode; hideCancel?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const close = useCallback(() => { setOpen(false); setErr(''); }, []);
  return (
    <>
      <button type="button" className={triggerClass} onClick={() => setOpen(true)}>{trigger}</button>
      {open && (
        <Modal title={title} onClose={close} size={size}>
          {/* onSubmit (not a form action) so React does not clear what was typed when the server returns an error. */}
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            start(async () => {
              const r = await action(fd);
              if (r?.error) { setErr(r.error); return; }
              close();
              if (r?.message) toast(r.message);
              if (redirectTo) router.push(redirectTo.replace(':id', String(r?.id ?? '')));
            });
          }}>
            <div className="modal-body">
              {err && <div className="alert alert-danger py-2 small">{err}</div>}
              {children}
            </div>
            <div className="modal-footer">
              {!hideCancel && <button type="button" className="btn btn-light" onClick={close}>Cancel</button>}
              <button className={`btn ${submitClass} px-4`} disabled={pending}>{pending ? <span className="spinner-border spinner-border-sm" /> : submitLabel}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

/** A button that runs a Server Action straight away (optionally after a confirm). */
export function ActionButton({ action, children, className = 'btn btn-primary', confirmText, redirectTo }: {
  action: () => Promise<Result>; children: ReactNode; className?: string; confirmText?: string; redirectTo?: string;
}) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const closeAsk = useCallback(() => setAsking(false), []);
  const run = () => start(async () => {
    const r = await action();
    if (r?.error) toast(r.error, true); else if (r?.message) toast(r.message);
    if (!r?.error && redirectTo) router.push(redirectTo);
  });
  const danger = /cancel|delete|remove|decline/i.test(confirmText ?? '');
  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={() => (confirmText ? setAsking(true) : run())}>
        {pending ? <span className="spinner-border spinner-border-sm" /> : children}
      </button>
      {asking && (
        <Modal title={<span className="d-inline-flex align-items-center gap-2"><span className={`confirm-ic ${danger ? 'danger' : ''}`}><i className={`bi ${danger ? 'bi-exclamation-triangle-fill' : 'bi-question-circle-fill'}`} /></span>Please confirm</span>} onClose={closeAsk} size="modal-confirm">
          <div className="modal-body"><p className="mb-0">{confirmText}</p></div>
          <div className="modal-footer">
            <button type="button" className="btn btn-light" onClick={closeAsk}>No, go back</button>
            <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'} px-4`} autoFocus onClick={() => { setAsking(false); run(); }}>Yes, continue</button>
          </div>
        </Modal>
      )}
    </>
  );
}

/** A switch that calls a Server Action with its new value. */
export function ActionSwitch({ checked, action, label }: { checked: boolean; action: (v: boolean) => Promise<Result>; label?: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <div className="form-check form-switch m-0">
      <input className="form-check-input" type="checkbox" role="switch" aria-label={label} defaultChecked={checked} disabled={pending}
        onChange={e => { const v = e.target.checked; start(async () => { const r = await action(v); if (r?.error) toast(r.error, true); else if (r?.message) toast(r.message); }); }} />
    </div>
  );
}

/* ---------- live refresh: re-reads server data so other portals' changes appear ---------- */
export function AutoRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible' && !openModals) router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

/* ---------- click-outside dropdown ---------- */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return { open, setOpen, ref };
}

export type NotificationItem = { id: number; text: string; link: string; read: boolean; at: Date };
export function Bell({ items, markRead }: { items: NotificationItem[]; markRead: () => Promise<Result> }) {
  const { open, setOpen, ref } = useDropdown();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [, start] = useTransition();
  const unread = items.filter(n => !n.read).length;
  const list = tab === 'all' ? items : items.filter(n => !n.read);
  const icon = (t: string) => (/emergency/i.test(t) ? ['bi-exclamation-octagon', 'var(--danger)'] : /complete|closed|rated/i.test(t) ? ['bi-check2-circle', 'var(--teal)'] : /message/i.test(t) ? ['bi-chat-dots', 'var(--info)'] : /assign|accepted|on the way|arrived/i.test(t) ? ['bi-person-check', 'var(--primary)'] : ['bi-bell', 'var(--warning)']);
  return (
    <div className="ff-dropdown" ref={ref}>
      <button type="button" className="icon-btn" title="Notifications" onClick={() => setOpen(!open)}><i className="bi bi-bell" />{unread > 0 && <span className="dot">{unread}</span>}</button>
      {open && (
        <div className="dropdown-menu notif-menu">
          <div className="notif-head">
            <div className="d-flex justify-content-between align-items-center"><h6 className="m-0 text-white">Notifications</h6><span className="badge bg-light text-dark">{unread} New</span></div>
            <div className="notif-tabs"><button type="button" className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All ({items.length})</button><button type="button" className={tab === 'unread' ? 'on' : ''} onClick={() => setTab('unread')}>Unread ({unread})</button></div>
          </div>
          <div className="notif-list">
            {list.length ? list.map(n => { const [ic, col] = icon(n.text); return (
              <Link key={n.id} href={n.link} className={`dropdown-item d-flex gap-3 ${n.read ? '' : 'unread'}`} onClick={() => setOpen(false)}>
                <span className="notif-ic" style={{ color: col, background: `color-mix(in srgb, ${col} 14%, transparent)` }}><i className={`bi ${ic}`} /></span>
                <span><span className="d-block text-dark">{n.text}</span><span className="small text-muted"><i className="bi bi-clock me-1" />{ago(n.at)}</span></span>
              </Link>); }) : <div className="p-4 text-center text-muted small"><i className="bi bi-bell-slash d-block fs-3 mb-2" />You&apos;re all caught up.</div>}
          </div>
          {unread > 0 && <div className="p-2 border-top text-center"><button type="button" className="btn btn-sm btn-light w-100" onClick={() => start(async () => { await markRead(); })}><i className="bi bi-check2-all me-1" />Mark all as read</button></div>}
        </div>
      )}
    </div>
  );
}

/* ---------- top-bar tools (Velzon-style) ---------- */
export function SidebarToggle() {
  useEffect(() => { if (localStorage.getItem('ff-sidebar') === 'collapsed') document.body.classList.add('sidebar-collapsed'); }, []);
  return (
    <button type="button" className="icon-btn" aria-label="Toggle menu" title="Toggle menu" onClick={() => {
      if (window.innerWidth < 992) document.body.classList.toggle('sidebar-open');
      else localStorage.setItem('ff-sidebar', document.body.classList.toggle('sidebar-collapsed') ? 'collapsed' : '');
    }}><i className="bi bi-list" /></button>
  );
}

export function UserMenu({ name, sub, logoutAction, links }: { name: string; sub: string; logoutAction: () => Promise<void>; links: NavItem[] }) {
  const { open, setOpen, ref } = useDropdown();
  const [dark, setDark] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => { if (open) { setDark(document.documentElement.getAttribute('data-bs-theme') === 'dark'); setFull(!!document.fullscreenElement); } }, [open]);
  const toggleFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); setOpen(false); };
  const toggleTheme = () => {
    const next = !dark; setDark(next);
    document.documentElement.setAttribute('data-bs-theme', next ? 'dark' : 'light');
    localStorage.setItem('ff-theme', next ? 'dark' : 'light');
  };
  return (
    <div className="ff-dropdown" ref={ref}>
      <button type="button" className={`btn border-0 rounded-0 user-block text-start ${open ? 'is-open' : ''}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ub-avatar">{initials(name)}<span className="ub-status" title="Online" /></span>
        <span className="ub-text d-none d-md-flex"><span className="ub-name">{name}</span><span className="ub-role">{sub}</span></span>
        <i className="bi bi-chevron-down ub-caret d-none d-md-inline" />
      </button>
      {open && (
        <div className="dropdown-menu ub-menu" role="menu">
          <div className="ub-section">Go to</div>
          {links.map(l => (
            <Link key={l.href} href={l.href} className="dropdown-item" role="menuitem" onClick={() => setOpen(false)}><i className={`bi ${l.icon}`} />{l.label}{!!l.badge && <span className={`badge ms-auto ${l.badgeClass ?? 'bg-danger'}`}>{l.badge}</span>}</Link>
          ))}
          <div className="ub-divider" />
          <div className="ub-section">Display</div>
          <button type="button" className="dropdown-item" role="menuitem" onClick={toggleFull}>
            <i className={`bi ${full ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen'}`} />{full ? 'Exit full screen' : 'Full screen'}
          </button>
          <button type="button" className="dropdown-item" role="menuitemcheckbox" aria-checked={dark} onClick={toggleTheme}>
            <i className={`bi ${dark ? 'bi-sun' : 'bi-moon-stars'}`} />Dark mode
            <span className={`ub-switch ${dark ? 'on' : ''}`} aria-hidden="true"><span /></span>
          </button>
          <div className="ub-divider" />
          <form action={logoutAction}><button className="dropdown-item ub-signout" role="menuitem"><i className="bi bi-box-arrow-right" />Sign out</button></form>
        </div>
      )}
    </div>
  );
}

export type NavItem = { href: string; label: string; icon: string; badge?: number; badgeClass?: string };
export function Sidebar({ nav, portalLabel, name, sub, logoutAction }: { nav: NavItem[]; portalLabel: string; name: string; sub: string; logoutAction: () => Promise<void> }) {
  const path = usePathname();
  const isActive = (href: string, i: number) => (i === 0 ? path === href : path === href || path.startsWith(href + '/'));
  useEffect(() => { document.body.classList.remove('sidebar-open'); }, [path]);
  return (
    <>
      <div className="sidebar-backdrop" onClick={() => document.body.classList.remove('sidebar-open')} />
      <aside className="ff-sidebar">
        <div className="ff-brand"><Link href={nav[0].href} className="brand"><span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span className="brand-text">Descon<b>services</b></span></Link></div>
        <div className="portal-tag">{portalLabel}</div>
        <nav>{nav.map((n, i) => (
          <Link key={n.href} href={n.href} className={isActive(n.href, i) ? 'active' : ''} title={n.label}><i className={`bi ${n.icon}`} /><span className="nav-label">{n.label}</span>
            {!!n.badge && <span className={`badge rounded-pill ${n.badgeClass ?? 'bg-danger'}`}>{n.badge}</span>}</Link>
        ))}</nav>
      </aside>
    </>
  );
}

export function PageTitle({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  const hit = [...nav].reverse().find((n, i) => path === n.href || (i < nav.length - 1 && path.startsWith(n.href + '/')));
  const label = hit?.label ?? nav[0].label;
  const detail = hit && path !== hit.href;
  return (
    <div className="page-head">
      <h2>{label}</h2>
      <nav className="crumb"><Link href={nav[0].href}>Home</Link><i className="bi bi-chevron-right" />{detail ? <><Link href={hit.href}>{label}</Link><i className="bi bi-chevron-right" />Details</> : <span className="text-dark">{label}</span>}</nav>
    </div>
  );
}

export function QuickSearch({ role }: { role: Role }) {
  const router = useRouter();
  const toast = useToast();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <form className="ff-search d-none d-md-flex" onSubmit={e => {
      e.preventDefault();
      const input = (e.currentTarget.elements.namedItem('q') as HTMLInputElement);
      const n = parseCode(input.value);
      if (!n) return toast('Type a request number, e.g. DS-1004', true);
      input.value = '';
      router.push(`/${role}/${role === 'employee' ? 'jobs' : 'requests'}/${n}`);
    }}>
      <i className="bi bi-search" /><input ref={ref} name="q" placeholder="Search a request by ID, e.g. DS-1004" autoComplete="off" /><kbd>⌘K</kbd>
    </form>
  );
}

/* ---------- signature pad (writes a PNG into a hidden input named "signature") ---------- */
export function SignaturePad() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const cv = canvas.current!;
    const r = cv.getBoundingClientRect();
    cv.width = r.width; cv.height = r.height;
    const ctx = cv.getContext('2d')!;
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a';
    let down = false;
    const pos = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const; };
    const dn = (e: PointerEvent) => { down = true; ctx.beginPath(); ctx.moveTo(...pos(e)); };
    const mv = (e: PointerEvent) => { if (!down) return; ctx.lineTo(...pos(e)); ctx.stroke(); };
    const up = () => { if (down && input.current) input.current.value = cv.toDataURL('image/png'); down = false; };
    cv.addEventListener('pointerdown', dn); cv.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    return () => { cv.removeEventListener('pointerdown', dn); cv.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, []);
  return (
    <>
      <canvas ref={canvas} className="sig-pad" />
      <input ref={input} type="hidden" name="signature" />
      <button type="button" className="btn btn-link btn-sm px-0" onClick={() => { const cv = canvas.current!; cv.getContext('2d')!.clearRect(0, 0, cv.width, cv.height); if (input.current) input.current.value = ''; }}>Clear signature</button>
    </>
  );
}

/* ---------- sign-in photo panel: rotating feature lines ---------- */
export function AuthSlides({ slides, images, children }: { slides: string[]; images: string[]; children?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    images.forEach(src => { const im = new Image(); im.src = src; });
  }, [images]);
  useEffect(() => { const t = setTimeout(() => setI(v => (v + 1) % slides.length), 5500); return () => clearTimeout(t); }, [i, tick, slides.length]);
  const go = (n: number) => { setI(n); setTick(t => t + 1); };
  return (
    <>
      <div className="auth-bg" aria-hidden="true">
        {images.map((src, n) => <div key={src} className={`auth-bg-img ${n === i ? 'on' : ''}`} style={{ backgroundImage: `url('${src}')` }} />)}
      </div>
      <div className="auth-side-top">{children}</div>
      <div className="auth-quote">
        <div className="auth-quote-ic"><i className="bi bi-quote" /></div>
        <p key={i}>{slides[i]}</p>
        <div className="auth-dots">{slides.map((s, n) => <button type="button" key={s} aria-label={`Slide ${n + 1}`} className={n === i ? 'on' : ''} onClick={() => go(n)} />)}</div>
      </div>
    </>
  );
}

/* ---------- sign-in form ---------- */
export function LoginForm({ role, needsPassword, passwordOptional, demo, demoPassword }: {
  role: Role; needsPassword: boolean; passwordOptional?: boolean; demo: [string, string][]; demoPassword?: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [email, setEmail] = useState(state.email ?? '');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const showPassword = needsPassword || passwordOptional;
  const fillDemo = (em: string) => {
    setEmail(em);
    if (demoPassword) setPassword(demoPassword);
  };
  return (
    <>
      <form action={action} noValidate>
        <input type="hidden" name="role" value={role} />
        <div className="mb-3"><label className="form-label fw-semibold" htmlFor="email">Email address</label>
          <div className="auth-input"><i className="bi bi-envelope" /><input type="email" className="form-control" id="email" name="email" placeholder="you@company.com" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div></div>
        {showPassword && <>
          <div className="mb-2"><div className="d-flex justify-content-between"><label className="form-label fw-semibold" htmlFor="pw">Password{passwordOptional ? <span className="text-muted fw-normal"> (if issued)</span> : null}</label><span className="small vx-forgot" title="Ask the system owner to reset it">Forgot password?</span></div>
            <div className="auth-input"><i className="bi bi-lock" /><input type={show ? 'text' : 'password'} className="form-control" id="pw" name="password" placeholder={passwordOptional ? 'Optional for demo accounts' : 'Enter your password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required={needsPassword && !passwordOptional} />
              <button type="button" className="auth-eye" onClick={() => setShow(!show)} title={show ? 'Hide password' : 'Show password'}><i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} /></button></div></div>
          {needsPassword && !passwordOptional && <div className="form-check mb-3 mt-3"><input className="form-check-input" type="checkbox" id="remember" defaultChecked /><label className="form-check-label" htmlFor="remember">Remember me</label></div>}
        </>}
        {state.error && <div className="alert alert-danger py-2 small">{state.error}</div>}
        <button className="btn btn-primary auth-submit w-100 mt-2" disabled={pending}>{pending ? <><span className="spinner-border spinner-border-sm" /> Signing in…</> : <>Sign in <i className="bi bi-arrow-right" /></>}</button>
      </form>
      {demo.length > 0 && (
        <div className="auth-demo">
          <div className="auth-or"><span>Demo accounts · click to fill</span></div>
          {demoPassword && (
            <div className="demo-password">
              <i className="bi bi-key-fill" />
              <span>Password for all accounts: <b>{demoPassword}</b></span>
            </div>
          )}
          <div className="demo-grid">
            {demo.map(([em, label]) => {
              const [name, org] = label.split(' · ');
              return (
                <button type="button" key={em} className={`demo-item ${email === em ? 'on' : ''}`} onClick={() => fillDemo(em)} title={em}>
                  <span className="demo-av">{name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
                  <span className="demo-txt"><b>{name}</b><small>{org ?? em}</small></span>
                  <i className="bi bi-check-circle-fill demo-ok" />
                </button>
              );
            })}
          </div></div>
      )}
    </>
  );
}

/** Opens the browser's print dialog (print or save the page as PDF). */
export function PrintButton({ className = 'btn btn-hero', children }: { className?: string; children: ReactNode }) {
  return <button type="button" className={className} onClick={() => window.print()}>{children}</button>;
}
