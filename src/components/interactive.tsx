'use client';
/* Client-side interactive components: modals, toasts, menus, live refresh, signature pad and sign-in form. */
import { endDraft } from './drafts';
import { createContext, useActionState, useCallback, useContext, useEffect, useOptimistic, useRef, useState, useTransition, type PointerEvent as DragEvent, type ReactNode, type TouchEvent } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { login, type LoginState } from '@/actions/auth';
import type { Ask, Result } from '@/actions/portal';
import { CITIES, ago, initials, parseCode, type Role } from '@/lib/format';
import type { Matches } from '@/lib/search';
import { shrinkImages } from '@/lib/shrink-images';
import { EmailInput, NameInput, PhoneInput } from './fields';
import { isOutdated, reachable, send, updateTab, watchForms } from './online';
import { Select } from './select';
import { ServiceLogo } from './service-logos';
import { Avatar, Brand, FoundIn, Hit, HitCode, leadOf, Opt, Req, StatusBadge, Tick } from './ui';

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
  useEffect(() => { if (flipped) { const t = setTimeout(() => backRef.current?.querySelector<HTMLInputElement>('input[name=contactName]')?.focus({ preventScroll: true }), 900); return () => clearTimeout(t); } }, [flipped]);
  return (
    <FlipCtx.Provider value={flip}>
      <div className={`vx-flip ${flipped ? 'is-flipped' : ''} ${turning ? 'is-turning' : ''}`}>
        <div className="vx-flip-inner">
          <div className="vx-face vx-face-front" inert={flipped}>{front}</div>
          <div className="vx-face vx-face-back vx-auth-card" ref={backRef} inert={!flipped}>
            <div className="vx-back-scroll">
              <button type="button" className="btn btn-light btn-sm vx-back-btn" onClick={() => flip(false)} tabIndex={flipped ? 0 : -1}><i className="bi bi-arrow-left" /> Back</button>
              <div className="vx-back-head">
                <h4 className="vx-back-title">Request client access</h4>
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
                    setDone(r?.message ?? 'Our team will review your request and email you.');
                  });
                }}>
                  <p className="vx-back-lead">These four details are enough. You can add the rest later, in your profile.</p>
                  {err && <div className="alert alert-danger py-2 small">{err}</div>}
                  <fieldset disabled={!flipped || pending}>
                    <div className="vx-back-short">
                      <div><label className="form-label">Your name<Req /></label><NameInput name="contactName" required placeholder="Full name" /></div>
                      <div><label className="form-label">Company name<Req /></label><input className="form-control" name="companyName" maxLength={100} required placeholder="e.g. GreenField Foods" /></div>
                      <div><label className="form-label">Email<Req /></label><EmailInput name="email" required /></div>
                      <div><label className="form-label">City<Req /></label><Select name="city" ariaLabel="City" defaultValue="" placeholder="Choose your city" options={CITIES.map(c => ({ value: c, label: c, icon: 'bi-geo-alt' }))} /></div>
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

/** Vuexy "Website Analytics"-style banner that cycles through slides of figures. */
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
  // a finger moves the slide sideways; up and down still scrolls the page (touch-action in the css)
  const body = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number } | null>(null);
  const moved = (e: TouchEvent<HTMLElement>) => {
    const t = e.changedTouches[0], x = from.current ? t.clientX - from.current.x : 0;
    return from.current && Math.abs(x) > 8 && Math.abs(x) > Math.abs(t.clientY - from.current.y) ? x : 0;
  };
  const letGo = (x = 0) => {
    if (body.current) body.current.style.translate = '';
    from.current = null; setPaused(false);
    if (Math.abs(x) > 40) go(x < 0 ? i + 1 : i - 1);
  };
  return (
    <div className="card vx-banner h-100" onPointerEnter={e => { if (e.pointerType === 'mouse') setPaused(true); }} onPointerLeave={e => { if (e.pointerType === 'mouse') setPaused(false); }}
      onTouchStart={e => { if (e.touches.length > 1) return letGo(); from.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setPaused(true); }}
      onTouchMove={e => { if (from.current && body.current) body.current.style.translate = `${moved(e)}px`; }}
      onTouchEnd={e => letGo(moved(e))} onTouchCancel={() => letGo()}>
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
      <div className="vx-banner-body" key={i} ref={body}>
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
/** On phones a pop-up is a sheet: hold the line (or the title) at its top and pull it down to close it. */
function useSheetDrag(onClose: () => void, phone = '(max-width: 767.98px)') {
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; y: number; dy: number; lastY: number; lastT: number; speed: number } | null>(null);
  const settle = (to: string) => {
    const el = sheet.current;
    if (el) { el.style.transition = 'transform .2s ease-out'; el.style.transform = to; }
  };
  const end = (e: DragEvent<HTMLElement>) => {
    const d = drag.current, el = sheet.current;
    if (!d || !el || d.id !== e.pointerId) return;
    drag.current = null;
    // far enough, or a quick flick down; a cancelled touch always goes back
    const flick = d.speed > 0.5 && d.dy > 30 && e.timeStamp - d.lastT < 80;
    if (e.type === 'pointerup' && (flick || d.dy > Math.min(160, el.offsetHeight * 0.35))) { settle('translateY(100%)'); setTimeout(onClose, 180); }
    else settle('translateY(0)');
  };
  const grip = {
    onPointerDown: (e: DragEvent<HTMLElement>) => {
      const el = sheet.current;
      if (!el || drag.current || e.button !== 0 || (e.target as HTMLElement).closest('button, a') || !matchMedia(phone).matches) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, y: e.clientY, dy: 0, lastY: e.clientY, lastT: e.timeStamp, speed: 0 };
      el.style.animation = 'none';
      el.style.transition = 'none';
    },
    onPointerMove: (e: DragEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || !sheet.current || d.id !== e.pointerId) return;
      d.speed = (e.clientY - d.lastY) / Math.max(1, e.timeStamp - d.lastT);
      d.lastY = e.clientY; d.lastT = e.timeStamp;
      d.dy = Math.max(0, e.clientY - d.y);
      sheet.current.style.transform = `translateY(${d.dy}px)`;
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
  return { sheet, grip };
}

/** Runs `cb` when the screen changes between the phone and the laptop layout (window resized, tablet turned) while `active`. */
export function useLayoutChange(active: boolean, cb: (laptop: boolean) => void) {
  const saved = useRef(cb);
  useEffect(() => { saved.current = cb; });
  useEffect(() => {
    if (!active) return;
    const mq = matchMedia('(min-width: 992px)');
    const h = () => saved.current(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [active]);
}

/** Calls `close` for the Escape key, and on Android for the phone's Back button, which then doesn't leave the page. Returns the clean-up. */
const layers: object[] = []; // what is open, the newest last: Escape closes only that one
function onBack(close: () => void) {
  const me = {};
  layers.push(me);
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && layers.at(-1) === me && close();
  const Watcher = matchMedia('(pointer: coarse)').matches ? (window as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy: () => void } }).CloseWatcher : undefined;
  const back = Watcher && new Watcher();
  if (back) back.onclose = close; else window.addEventListener('keydown', esc);
  return () => { layers.splice(layers.indexOf(me), 1); window.removeEventListener('keydown', esc); back?.destroy(); };
}

/** For cards in the top bar, which stays while pages change: Back closes them, and so does going to another page (iPhones have no Back button to catch). */
function useCloseOnBack(open: boolean, close: () => void) {
  const saved = useRef(close);
  useEffect(() => { saved.current = close; });
  const path = usePathname();
  useEffect(() => saved.current(), [path]);
  useEffect(() => {
    if (!open) return;
    const h = () => saved.current();
    const stop = onBack(h);
    window.addEventListener('popstate', h);
    return () => { stop(); window.removeEventListener('popstate', h); };
  }, [open]);
}

let openModals = 0;
const stay = () => {};
/** Without `onClose` it cannot be closed: what is in it has to be done first. */
export function Modal({ title, onClose = stay, size = '', children }: { title: ReactNode; onClose?: () => void; size?: string; children: ReactNode }) {
  const { sheet, grip } = useSheetDrag(onClose);
  useEffect(() => {
    openModals++;
    document.body.style.overflow = 'hidden';
    const stop = onBack(onClose);
    return () => { openModals--; if (!openModals) document.body.style.overflow = ''; stop(); window.dispatchEvent(new Event('ff-modal-closed')); };
  }, [onClose]);
  // Rendered into <body> so a transformed ancestor (e.g. a card's hover lift) can never trap the fixed overlay.
  return createPortal(
    <div className="modal ff-modal" role="dialog" aria-modal="true" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={sheet} className={`modal-dialog modal-dialog-scrollable ${size}`}>
        <div className="modal-content">
          {onClose !== stay && <div className="sheet-grab" aria-hidden="true" {...grip} />}
          <div className="modal-header" {...(onClose !== stay && grip)}><h5 className="modal-title fw-bold">{title}</h5>{onClose !== stay && <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />}</div>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** A button that opens a modal containing a form; the form is sent to a Server Action. */
export function ModalForm({ trigger, triggerClass = 'btn btn-primary', title, action, submitLabel = 'Save', submitClass = 'btn-primary', size = '', redirectTo, children, hideCancel, autoOpen }: {
  trigger: ReactNode; triggerClass?: string; title: ReactNode; action: (fd: FormData) => Promise<Result>;
  submitLabel?: ReactNode; submitClass?: string; size?: string; redirectTo?: string; children: ReactNode; hideCancel?: boolean; autoOpen?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (autoOpen) setOpen(true); }, [autoOpen]);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const [ask, setAsk] = useState<{ q: Ask; fd: FormData } | null>(null);
  const closeAsk = useCallback(() => setAsk(null), []);
  const close = useCallback(() => { setOpen(false); setErr(''); setAsk(null); }, []);
  const save = async (fd: FormData) => {
    const r = await send(() => action(fd));
    if (r?.error) { setAsk(null); setErr(r.error); document.querySelector('.modal-body')?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if ('ask' in r && r.ask) { setAsk({ q: r.ask, fd }); return; }
    endDraft(fd.get('draft'));
    close();
    if ('message' in r && r.message) toast(r.message);
    if (redirectTo) router.push(redirectTo.replace(':id', String(('id' in r && r.id) || '')));
  };
  return (
    <>
      {ask && open && <AskBox ask={ask.q} pending={pending} onNo={closeAsk} onPick={v => { ask.fd.set('answer', v); start(() => save(ask.fd)); }} />}
      <button type="button" className={triggerClass} onClick={() => setOpen(true)}>{trigger}</button>
      {open && (
        <Modal title={title} onClose={close} size={size}>
          {/* onSubmit (not a form action) so React does not clear what was typed when the server returns an error.
              autoComplete off: the browser's list of old entries covers the form, and stays behind when the phone keyboard closes. */}
          <form autoComplete="off" onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const body = e.currentTarget.querySelector('.modal-body');
            start(async () => {
              const ready = await shrinkImages(fd);
              if (ready.error) { setErr(ready.error); body?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
              await save(ready.fd);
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

function ConfirmBox({ text, danger, onYes, onNo }: { text: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Modal title={<span className="d-inline-flex align-items-center gap-2"><span className={`confirm-ic ${danger ? 'danger' : ''}`}><i className={`bi ${danger ? 'bi-exclamation-triangle-fill' : 'bi-question-circle-fill'}`} /></span>Please confirm</span>} onClose={onNo} size="modal-confirm">
      <div className="modal-body"><p className="mb-0">{text}</p></div>
      <div className="modal-footer">
        <button type="button" className="btn btn-light" onClick={onNo}>No, go back</button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'} px-4`} autoFocus onClick={onYes}>Yes, continue</button>
      </div>
    </Modal>
  );
}

/** A question from the server with its own answers. Closing it saves nothing. */
export function AskBox({ ask, pending, onPick, onNo }: { ask: Ask; pending: boolean; onPick: (value: string) => void; onNo: () => void }) {
  return (
    <Modal title={ask.title} onClose={onNo} size="modal-ask">
      <div className="modal-body"><p className="mb-0">{ask.text}</p>
        {ask.lines && <ul className="ask-list">{ask.lines.map((l, i) => <li key={i}><b>{l.name}</b><span>{l.note}</span></li>)}</ul>}</div>
      <div className="modal-footer">{ask.options.map((o, i) => <button key={o.value} type="button" className={`btn ${i ? 'btn-primary' : 'btn-light'}`} disabled={pending} onClick={() => onPick(o.value)}>{o.label}</button>)}</div>
    </Modal>
  );
}

/** A button that runs a Server Action straight away (optionally after a confirm). With `blocked` it only tells why it can't be used. */
export function ActionButton({ action, children, className = 'btn btn-primary', confirmText, redirectTo, blocked, title }: {
  action: () => Promise<Result>; children: ReactNode; className?: string; confirmText?: string; redirectTo?: string; blocked?: string; title?: string;
}) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const closeAsk = useCallback(() => setAsking(false), []);
  const run = () => start(async () => {
    const r = await send(action);
    if (r?.error) toast(r.error, true); else if ('message' in r && r.message) toast(r.message);
    if (!r?.error && redirectTo) router.push(redirectTo);
  });
  const danger = /cancel|delete|remove|decline|\bblock\b/i.test(confirmText ?? '');
  return (
    <>
      <button type="button" className={`${className} ${blocked ? 'is-blocked' : ''}`} title={title} disabled={pending} onClick={() => (blocked ? toast(blocked, true) : confirmText ? setAsking(true) : run())}>
        {pending ? <span className="spinner-border spinner-border-sm" /> : children}
      </button>
      {asking && <ConfirmBox text={confirmText!} danger={danger} onNo={closeAsk} onYes={() => { setAsking(false); run(); }} />}
    </>
  );
}

/** A switch that calls a Server Action with its new value. */
export function ActionSwitch({ checked, action, label, confirmOff }: { checked: boolean; action: (v: boolean, answer?: string) => Promise<Result>; label?: string; confirmOff?: string }) {
  const [pending, start] = useTransition();
  const [on, setOn] = useOptimistic(checked); // moves at once, and goes back by itself if the action fails
  const [asking, setAsking] = useState(false);
  const toast = useToast();
  const closeAsk = useCallback(() => setAsking(false), []);
  const [ask, setAsk] = useState<Ask | null>(null);
  const dropAsk = useCallback(() => setAsk(null), []);
  const run = (v: boolean, answer?: string) => start(async () => {
    setOn(v);
    const r = await send(() => (answer ? action(v, answer) : action(v)));
    setAsk((r && 'ask' in r && r.ask) || null);
    if (r?.error) toast(r.error, true); else if ('message' in r && r.message) toast(r.message);
  });
  return (
    <div className="form-check form-switch m-0">
      <input className="form-check-input" type="checkbox" role="switch" aria-label={label} title={label} checked={on} disabled={pending}
        onChange={e => { if (!e.target.checked && confirmOff) setAsking(true); else run(e.target.checked); }} />
      {asking && <ConfirmBox text={confirmOff!} onNo={closeAsk} onYes={() => { setAsking(false); run(false); }} />}
      {ask && <AskBox ask={ask} pending={pending} onNo={dropAsk} onPick={v => run(true, v)} />}
    </div>
  );
}

/** A scrolling list that keeps its current item (aria-current) in view. */
export function ScrollToCurrent({ className, label, current, children }: { className: string; label: string; current?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = ref.current!, item = box.querySelector('[aria-current]')?.parentElement;
    if (!item) return;
    const b = box.getBoundingClientRect(), i = item.getBoundingClientRect();
    if (i.left < b.left || i.right > b.right) box.scrollLeft += i.left - b.left - (b.width - i.width) / 2;
    if (i.top < b.top || i.bottom > b.bottom) box.scrollTop += i.top - b.top - (b.height - i.height) / 2;
  }, [current]);
  return <nav ref={ref} className={className} aria-label={label}>{children}</nav>;
}

/* ---------- live refresh: re-reads server data so other portals' changes appear ---------- */
export function AutoRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    // checks the connection first: refreshing without one would replace the page with an error.
    // Not on an outdated page: that would reload it and lose typed text, so the app offers it in <UpdateBanner> and a browser tab waits for a safe moment.
    const refresh = async () => { if (document.visibilityState === 'visible' && !openModals && await reachable() && !openModals) { if (isOutdated()) updateTab(); else router.refresh(); } };
    const stop = watchForms();
    const t = setInterval(refresh, seconds * 1000);
    document.addEventListener('visibilitychange', refresh); // straight away when the app is opened again
    return () => { clearInterval(t); stop(); document.removeEventListener('visibilitychange', refresh); };
  }, [router, seconds]);
  return null;
}

/* ---------- click-outside dropdown ---------- */
export function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  useLayoutChange(open, () => setOpen(false));
  useCloseOnBack(open, () => setOpen(false));
  // on phones and small tablets the menu is a sheet too
  const { sheet, grip } = useSheetDrag(() => setOpen(false), '(max-width: 991.98px)');
  return { open, setOpen, ref, sheet, grip };
}

export type NotificationItem = { id: number; text: string; link: string; read: boolean; at: Date };
export function Bell({ items: saved, markRead }: { items: NotificationItem[]; markRead: (id?: number) => Promise<Result> }) {
  const { open, setOpen, ref, sheet, grip } = useDropdown();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [, start] = useTransition();
  // ids opened just now: the count drops at once, without waiting for the server
  const [opened, setOpened] = useState<number[]>([]);
  const items = saved.map(n => (opened.includes(n.id) ? { ...n, read: true } : n));
  const openItem = (n: NotificationItem) => {
    setOpen(false);
    if (n.read) return;
    setOpened(v => [...v, n.id]);
    start(async () => { const r = await send(() => markRead(n.id)); if (r?.error) setOpened(v => v.filter(id => id !== n.id)); });
  };
  const unread = items.filter(n => !n.read).length;
  const list = tab === 'all' ? items : items.filter(n => !n.read);
  const icon = (t: string) => (/emergency/i.test(t) ? ['bi-exclamation-octagon', 'var(--danger)'] : /complete|closed|rated/i.test(t) ? ['bi-check2-circle', 'var(--teal)'] : /assign|accepted|on the way|arrived/i.test(t) ? ['bi-person-check', 'var(--primary)'] : ['bi-bell', 'var(--warning)']);
  return (
    <div className="ff-dropdown" ref={ref}>
      <button type="button" className="icon-btn" title="Notifications" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={open} onClick={() => setOpen(!open)}><i className="bi bi-bell" />{unread > 0 && <span className="dot">{unread}</span>}</button>
      {open && <div className="sheet-back" onClick={() => setOpen(false)} />}
      {open && (
        <div className="dropdown-menu notif-menu" ref={sheet}>
          <div className="notif-head" {...grip}>
            <div className="sheet-grab" aria-hidden="true" />
            <div className="d-flex justify-content-between align-items-center"><h6 className="m-0 text-white">Notifications</h6><span className="badge bg-light text-dark">{unread} New</span></div>
            <div className="notif-tabs"><button type="button" className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All ({items.length})</button><button type="button" className={tab === 'unread' ? 'on' : ''} onClick={() => setTab('unread')}>Unread ({unread})</button></div>
          </div>
          <div className="notif-list">
            {list.length ? list.map(n => { const [ic, col] = icon(n.text); return (
              <Link key={n.id} href={n.link} className={`dropdown-item d-flex gap-3 ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                <span className="notif-ic" style={{ color: col, background: `color-mix(in srgb, ${col} 14%, transparent)` }}><i className={`bi ${ic}`} /></span>
                <span><span className="d-block text-dark">{n.text}</span><span className="small text-muted"><i className="bi bi-clock me-1" />{ago(n.at)}</span></span>
              </Link>); }) : <div className="p-4 text-center text-muted small"><i className="bi bi-bell-slash d-block fs-3 mb-2" />You&apos;re all caught up.</div>}
          </div>
          {unread > 0 && <div className="p-2 border-top text-center"><button type="button" className="btn btn-sm btn-light w-100" onClick={() => { setOpen(false); start(async () => { await markRead(); }); }}><i className="bi bi-check2-all me-1" />Mark all as read</button></div>}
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

export function FullscreenToggle() {
  const [full, setFull] = useState(false);
  const [supported, setSupported] = useState(true);
  useEffect(() => {
    setSupported(document.fullscreenEnabled); // iPhones cannot show a page full screen
    const sync = () => setFull(!!document.fullscreenElement);
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!supported) return null;
  const label = full ? 'Exit full screen' : 'Full screen';
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label}
      onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }}>
      <i className={`bi ${full ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen'} fs-6`} />
    </button>
  );
}

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.getAttribute('data-bs-theme') === 'dark'); }, []);
  const toggle = () => {
    const next = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
    setDark(next === 'dark');
    document.documentElement.setAttribute('data-bs-theme', next);
    localStorage.setItem('ff-theme', next);
  };
  return { dark, toggle };
}

/** Profile at the foot of the sidebar; its menu opens upwards. */
function UserMenu({ name, photo, sub, profile, logoutAction }: { name: string; photo?: string | null; sub: string; profile?: string; logoutAction: () => Promise<void> }) {
  const { open, setOpen, ref } = useDropdown();
  const { dark, toggle: toggleTheme } = useTheme();
  const path = usePathname();
  useEffect(() => setOpen(false), [path, setOpen]);
  const avatar = <span className="ub-avatar">{initials(name)}{photo && <img src={photo} alt="" />}<span className="ub-status" title="Online" /></span>;
  return (
    <div className="ff-dropdown ff-sidebar-foot" ref={ref}>
      {open && (
        <div className="dropdown-menu ub-menu">
          <div className="ub-head">{avatar}<span className="ub-text"><b>{name}</b><small>{sub}</small></span></div>
          <div role="menu" aria-label="Account">
          {profile && <Link href={profile} className="dropdown-item" role="menuitem"><i className="bi bi-person" />My profile<i className="bi bi-chevron-right ub-go" /></Link>}
          <button type="button" className="dropdown-item" role="menuitemcheckbox" aria-checked={dark} onClick={toggleTheme}>
            <i className={`bi ${dark ? 'bi-sun' : 'bi-moon-stars'}`} />Dark mode
            <span className={`ub-switch ${dark ? 'on' : ''}`} aria-hidden="true"><span /></span>
          </button>
          <div className="ub-divider" role="separator" />
          <form action={logoutAction} role="none"><button className="dropdown-item ub-signout" role="menuitem"><i className="bi bi-box-arrow-right" />Sign out</button></form>
          </div>
        </div>
      )}
      <button type="button" className={`user-block ${open ? 'is-open' : ''}`} title={name} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {avatar}
        <span className="ub-text"><span className="ub-name">{name}</span><span className="ub-role">{sub}</span></span>
      </button>
    </div>
  );
}

/** `tab` is the short name shown in the phone's bottom bar; pages without it are listed under "More". */
export type NavItem = { href: string; label: string; icon: string; tab?: string; short?: string; badge?: number; badgeClass?: string };
export function Sidebar({ nav, portalLabel, name, photo, sub, logoutAction }: { nav: NavItem[]; portalLabel: string; name: string; photo?: string | null; sub: string; logoutAction: () => Promise<void> }) {
  const path = usePathname();
  const isActive = (href: string, i: number) => (i === 0 ? path === href : path === href || path.startsWith(href + '/'));
  useEffect(() => { document.body.classList.remove('sidebar-open'); }, [path]);
  return (
    <>
      <div className="sidebar-backdrop" onClick={() => document.body.classList.remove('sidebar-open')} />
      <aside className="ff-sidebar">
        <div className="ff-brand"><Link href={nav[0].href} className="brand"><Brand /></Link></div>
        <div className="portal-tag">{portalLabel}</div>
        <nav aria-label="Main menu">{nav.map((n, i) => (
          <Link key={n.href} href={n.href} className={isActive(n.href, i) ? 'active' : ''} title={n.label}><i className={`bi ${n.icon}`} /><span className="nav-label">{n.label}</span>
            {!!n.badge && <span className={`badge rounded-pill ${n.badgeClass ?? 'bg-danger'}`}>{n.badge}</span>}</Link>
        ))}</nav>
        <UserMenu name={name} photo={photo} sub={sub} profile={nav.find(n => n.href.endsWith('/profile'))?.href} logoutAction={logoutAction} />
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
      <h1>{label}</h1>
      <nav className="crumb" aria-label="Where you are"><Link href={nav[0].href}>Home</Link><i className="bi bi-chevron-right" />{detail ? <><Link href={hit.href}>{label}</Link><i className="bi bi-chevron-right" />Details</> : <span className="text-dark">{label}</span>}</nav>
    </div>
  );
}

const SEARCH_HINT: Record<Role, string> = {
  admin: 'Search requests by number, client, city or employee',
  client: 'Search your requests by number, service or plant',
  employee: 'Search your jobs by number, service or city',
};
const SEARCH_HINT_PHONE: Record<Role, string> = { admin: 'Number, client or city', client: 'Number, service or plant', employee: 'Number, service or city' };
/** Top-bar search: matches appear while typing. Enter opens a request number, or shows every match in the requests list. On phones it opens from an icon. */
export function QuickSearch({ role }: { role: Role }) {
  const router = useRouter();
  const toast = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false); // phones only
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Matches & { q: string } | null>(null);
  const text = q.trim();
  const close = () => { setOpen(false); setQ(''); };
  useCloseOnBack(open || !!text, close);
  const [keys, setKeys] = useState('⌘K');
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) setKeys('Ctrl K');
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(matchMedia('(max-width: 767.98px)').matches); ref.current?.focus(); } };
    const show = () => setOpen(true); // from the phone's "More" sheet
    window.addEventListener('keydown', k); window.addEventListener('ff-search', show);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('ff-search', show); };
  }, []);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  useEffect(() => {
    if (!text) return setFound(null);
    const stop = new AbortController(); // a slower, older answer never replaces a newer one
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?${new URLSearchParams({ role, q: text })}`, { signal: stop.signal });
        setFound(r.ok ? { ...await r.json() as Matches, q: text } : null);
      } catch { if (!stop.signal.aborted) { setFound(null); void reachable(); } }
    }, 200);
    return () => { clearTimeout(t); stop.abort(); };
  }, [text, role]);
  useEffect(() => {
    if (!text) return;
    const away = (e: PointerEvent) => { if (!form.current?.contains(e.target as Node)) setQ(''); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [text]);
  const page = `/${role}/${role === 'employee' ? 'jobs' : 'requests'}`;
  const go = (href: string) => { ref.current?.blur(); close(); router.push(href); };
  const all = `${page}?q=${encodeURIComponent(text)}`;
  return (
    <>
      <button type="button" className={`icon-btn ff-search-open d-md-none ${role === 'employee' ? 'd-none' : ''}`} aria-label="Search" title="Search" onClick={() => setOpen(true)}><i className="bi bi-search" /></button>
      <form ref={form} className={`ff-search ${open ? 'is-open' : ''}`} role="search"
        onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setQ(''); }}
        onKeyDown={e => {
          if (e.key === 'Escape') { close(); ref.current?.blur(); }
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          const stops: HTMLElement[] = [ref.current!, ...e.currentTarget.querySelectorAll<HTMLElement>('.ff-found a')];
          if (stops.length < 2) return;
          e.preventDefault();
          stops[(stops.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1) + stops.length) % stops.length].focus();
        }}
        onSubmit={e => {
          e.preventDefault();
          const n = parseCode(text);
          if (n) return go(`${page}/${n}`);
          if (!text) return toast(role === 'employee' ? 'Type a job number, e.g. DS-1004' : 'Type a request number or a word to search for', true);
          if (role !== 'employee') return go(all);
          if (found?.q === text && found.items[0]) go(`${page}/${found.items[0].id}`); // engineers have no list page of their own to show
        }}>
        <i className="bi bi-search" /><input ref={ref} name="q" value={q} onChange={e => setQ(e.target.value)} aria-label={SEARCH_HINT[role]} placeholder={(open ? SEARCH_HINT_PHONE : SEARCH_HINT)[role]} autoComplete="off" enterKeyHint="search" /><kbd>{keys}</kbd>
        <button type="button" className="ff-search-close" aria-label="Close search" onClick={close}><i className="bi bi-x-lg" /></button>
        {text && found && (
          <div className="ff-found">
            <div className="visually-hidden" role="status">{found.total === 1 ? '1 match' : `${found.total} matches`}</div>
            {found.items.map(m => (
              <Link key={m.id} href={`${page}/${m.id}`} prefetch={false} onClick={close}>
                <ServiceLogo serviceId={m.serviceId} categoryId={m.categoryId} color={m.color ?? 'var(--primary)'} size={36} className="req-logo" />
                <span className="ff-found-main">
                  <b><Hit text={m.title} q={found.q} /></b>
                  <small><HitCode id={m.id} q={found.q} />{m.client && <>{' · '}<Hit text={m.client} q={found.q} /></>}{' · '}<Hit text={m.place} q={found.q} /></small>
                  <FoundIn icon="bi-grid" label="Category" text={m.category} q={found.q} />
                  {m.team.length > 0 && <FoundIn icon="bi-person" label="Engineer" text={leadOf(m.team.map(name => ({ name })), found.q).name} q={found.q} />}
                </span>
                <StatusBadge status={m.status} />
              </Link>
            ))}
            {!found.total && <p>No matches for “{found.q}”</p>}
            {role !== 'employee' && found.total > found.items.length && <Link href={all} className="ff-found-all" onClick={close}>Show all {found.total} matches</Link>}
          </div>
        )}
      </form>
    </>
  );
}

/** The search box of a list: the list follows while typing. `q` is what the list shows now. */
export function LiveSearch({ action, q, className, children }: { action: string; q: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sent = useRef(q.trim());
  const box = () => form.current!.elements.namedItem('q') as HTMLInputElement;
  // a search that came from somewhere else (a link, the top bar) shows in the box too, but never while someone types in it
  useEffect(() => { if (document.activeElement !== box()) { box().value = q; sent.current = q.trim(); } }, [q]);
  const run = () => {
    clearTimeout(timer.current);
    const text = box().value.trim();
    if (text === sent.current) return;
    sent.current = text;
    const p = new URLSearchParams();
    new FormData(form.current!).forEach((v, k) => { const t = String(v).trim(); if (t) p.set(k, t); });
    router.replace(p.size ? `${action}?${p}` : action, { scroll: false });
  };
  useEffect(() => { if (document.activeElement === box()) run(); return () => clearTimeout(timer.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- letters typed before the page had finished loading
  return (
    <form ref={form} className={className} action={action} onSubmit={e => { e.preventDefault(); run(); }} onBlur={run}
      onInput={() => { clearTimeout(timer.current); timer.current = setTimeout(run, 250); }}>{children}</form>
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
        <div className="auth-dots">{slides.map((s, n) => <button type="button" tabIndex={-1} key={s} aria-label={`Slide ${n + 1}`} className={n === i ? 'on' : ''} onClick={() => go(n)} />)}</div>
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
  const [clock, setClock] = useState({ of: state, left: 0 }); // counts down to the next try
  const left = clock.of === state ? clock.left : state.wait ?? 0;
  useEffect(() => {
    const until = Date.now() + (state.wait ?? 0) * 1000;
    const tick = () => { const s = Math.max(0, Math.ceil((until - Date.now()) / 1000)); setClock({ of: state, left: s }); return s; };
    if (!tick()) return;
    const t = setInterval(() => { if (!tick()) clearInterval(t); }, 500);
    return () => clearInterval(t);
  }, [state]);
  const waiting = left > 0 && email.trim().toLowerCase() === state.email; // another account may still sign in
  const over = !!state.wait && !left && !pending; // the wait has ended
  const showPassword = needsPassword || passwordOptional;
  const fillDemo = (em: string) => {
    setEmail(em);
    if (demoPassword) setPassword(demoPassword);
  };
  return (
    <>
      <form action={action} noValidate>
        <input type="hidden" name="role" value={role} />
        <div className="mb-3"><label className="form-label fw-semibold" htmlFor="email">Email address<Req /></label>
          <div className="auth-input"><i className="bi bi-envelope" /><input type="email" className="form-control" id="email" name="email" placeholder="you@company.com" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div></div>
        {showPassword && <>
          <div className="mb-2 position-relative"><label className="form-label fw-semibold" htmlFor="pw">Password{passwordOptional ? <span className="text-muted fw-normal"> (if issued)</span> : <Req />}</label>
            <div className="auth-input"><i className="bi bi-lock" /><input type={show ? 'text' : 'password'} className="form-control" id="pw" name="password" placeholder={passwordOptional ? 'Optional for demo accounts' : 'Enter your password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required={needsPassword && !passwordOptional} />
              <button type="button" className="auth-eye" onClick={() => setShow(!show)} title={show ? 'Hide password' : 'Show password'}><i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} /></button></div>
            {/* After the password box, so Tab goes from the email straight to the password. */}
            <Link href={`/${role}/forgot`} className="small vx-forgot vx-forgot-top">Forgot password?</Link></div>
          {needsPassword && !passwordOptional && <div className="form-check mb-3 mt-3"><Tick id="remember" defaultChecked /><label className="form-check-label" htmlFor="remember">Remember me</label></div>}
        </>}
        {state.error && !over && <div className="alert alert-danger py-2 small" role="alert">{state.error}{waiting && <> Please wait before you try again, or use “Forgot password?”.</>}</div>}
        {over && <div className="alert alert-info py-2 small" role="status">You can try again now.</div>}
        <button className="btn btn-primary auth-submit w-100 mt-2" disabled={pending || waiting}>{waiting ? <><i className="bi bi-clock" /> Try again in {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</> : pending ? <><span className="spinner-border spinner-border-sm" /> Signing in…</> : <>Sign in <i className="bi bi-arrow-right" /></>}</button>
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
