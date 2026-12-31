'use client';
/* Styled drop-down that replaces the browser's own <select> menu.
   Works inside forms (a hidden input carries `name`/value) and as a controlled filter (value + onChange). */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ServiceLogo } from './service-logos';
import { CITIES } from '@/lib/format';

export type SelectOption = { value: string; label: string; cat?: string; icon?: string };

export function Select({ name, options, value, defaultValue, onChange, size, className = '', style, placeholder = 'Select…', required, ariaLabel }: {
  name?: string; options: SelectOption[]; value?: string; defaultValue?: string; onChange?: (v: string) => void;
  size?: 'sm'; className?: string; style?: CSSProperties; placeholder?: string; required?: boolean; ariaLabel?: string;
}) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean; maxH: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const id = useId();
  const selected = options.find(o => o.value === current);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12, above = r.top - 12;
    const want = Math.min(300, options.length * 40 + 12);
    const up = below < want && above > below;
    // too wide to start at the button's left side: end at its right side instead, and never leave the screen
    const wide = Math.max(r.width, 200), w = Math.max(wide, list.current?.offsetWidth ?? 0), end = document.documentElement.clientWidth - 12;
    setPos({ left: r.left + w <= end ? r.left : Math.max(12, Math.min(r.right, end) - w), top: up ? r.top - 6 : r.bottom + 6, width: wide, up, maxH: Math.max(140, Math.min(300, up ? above : below)) });
  }, [options.length]);

  const show = () => { setActive(Math.max(0, options.findIndex(o => o.value === current))); place(); setOpen(true); };
  const pick = (v: string) => { if (value === undefined) setInner(v); if (v !== current) onChange?.(v); setOpen(false); btn.current?.focus(); };

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { const t = e.target as Node; if (!btn.current?.contains(t) && !list.current?.contains(t)) setOpen(false); };
    const move = (e: Event) => { if (list.current && e.target instanceof Node && list.current.contains(e.target)) return; place(); };
    document.addEventListener('mousedown', away);
    window.addEventListener('scroll', move, true);
    window.addEventListener('resize', move);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('scroll', move, true); window.removeEventListener('resize', move); };
  }, [open, place]);
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') { setOpen(false); return; }
    if (e.key === 'Escape') { if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } return; }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'].includes(e.key)) e.preventDefault();
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) show(); return; }
    if (e.key === 'ArrowDown') setActive(a => Math.min(options.length - 1, a + 1));
    else if (e.key === 'ArrowUp') setActive(a => Math.max(0, a - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(options.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') { const o = options[active]; if (o) pick(o.value); }
    else if (e.key.length === 1) {
      const now = Date.now(), t = typed.current;
      t.text = (now - t.at > 700 ? '' : t.text) + e.key.toLowerCase(); t.at = now;
      const i = options.findIndex(o => o.label.toLowerCase().startsWith(t.text));
      if (i >= 0) setActive(i);
    }
  };

  const logo = (o?: SelectOption) => o?.cat ? <ServiceLogo categoryId={o.cat} color="var(--primary)" size={22} variant="image" className="ffs-logo" /> : o?.icon ? <i className={`bi ${o.icon} ffs-ic`} /> : null;

  return (
    <div className={`ffs ${size === 'sm' ? 'ffs-sm' : ''} ${open ? 'is-open' : ''} ${className}`} style={style}>
      {name && <input type="hidden" name={name} value={current} required={required} />}
      <button ref={btn} type="button" className="ffs-btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-label={ariaLabel && `${ariaLabel}: ${selected?.label ?? placeholder}`}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={key}>
        {logo(selected)}
        <span className={`ffs-val ${selected ? '' : 'is-ph'}`}>{selected?.label ?? placeholder}</span>
        <i className="bi bi-chevron-down ffs-chev" />
      </button>
      {open && pos && createPortal(
        <ul ref={list} id={`${id}-list`} role="listbox" className={`ffs-menu ${pos.up ? 'is-up' : ''}`} onKeyDown={key}
          style={{ left: pos.left, top: pos.top, minWidth: pos.width, maxHeight: pos.maxH, transform: pos.up ? 'translateY(-100%)' : undefined }}>
          {options.map((o, i) => (
            <li key={o.value} role="option" aria-selected={o.value === current} className={`${o.value === current ? 'is-sel' : ''} ${i === active ? 'is-act' : ''}`}
              onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => pick(o.value)}>
              {logo(o)}<span className="ffs-opt">{o.label}</span>{o.value === current && <i className="bi bi-check2 ffs-tick" />}
            </li>
          ))}
        </ul>, document.body)}
    </div>
  );
}

/** Plant chooser for the request form: the client's plants, or a new site in any industrial city. */
/** A list of reasons, with a last choice to type another one. The form gets either as `reason`. */
export function ReasonPicker({ reasons }: { reasons: string[] }) {
  const [v, setV] = useState(reasons[0]);
  const own = v === '__own';
  return (
    <>
      <Select name={own ? undefined : 'reason'} value={v} onChange={setV} ariaLabel="Reason"
        options={[...reasons.map(r => ({ value: r, label: r })), { value: '__own', label: 'Other reason…', icon: 'bi-pencil' }]} />
      {own && <textarea className="form-control mt-2" name="reason" rows={2} maxLength={200} required autoFocus aria-label="Your reason" placeholder="Type your reason" />}
    </>
  );
}

/** The client's own city: the first choice wherever they add a site. */
export const HomeCity = createContext('');

export const SiteFields = ({ was = {} }: { was?: Record<string, string> }) => (
  <>
    <Select name="newCity" ariaLabel="City" defaultValue={was.newCity || useContext(HomeCity) || 'Lahore'} options={CITIES.map(c => ({ value: c, label: c, icon: 'bi-geo-alt' }))} />
    <input className="form-control" name="newSite" defaultValue={was.newSite} placeholder="Site name (optional)" />
    <input className="form-control" name="newAddress" defaultValue={was.newAddress} required placeholder="Address *  e.g. Plot 12" />
  </>
);

/** `was`: the kept values of an unfinished request. */
export function PlantPicker({ plants, current, was }: { plants: { id: string; name: string }[]; current?: string; was?: Record<string, string> }) {
  const [v, setV] = useState(current && (current === '__new' || plants.some(p => p.id === current)) ? current : plants[0]?.id ?? '__new');
  return (
    <>
      <Select name="plantId" value={v} onChange={setV} ariaLabel="Plant"
        options={[...plants.map(p => ({ value: p.id, label: p.name, icon: 'bi-buildings' })), { value: '__new', label: 'Another site / city…', icon: 'bi-plus-circle' }]} />
      {v === '__new' && (
        <div className="new-site"><SiteFields was={was} /></div>
      )}
    </>
  );
}
