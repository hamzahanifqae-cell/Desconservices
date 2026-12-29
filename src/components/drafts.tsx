'use client';
/* Client portal: keeps an unfinished request while it is typed, so the client can go on later where they stopped. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { DRAFT_STEPS, type Draft } from '@/lib/draft-steps';
import { fmtDT } from '@/lib/format';

/** The client's unfinished requests, or null outside the client portal (nothing is saved there). */
const Drafts = createContext<Draft[] | null>(null);
const post = (body: object) => fetch('/api/drafts', { method: 'POST', body: JSON.stringify(body), keepalive: true });

/** What this page saved or finished since it loaded; newer than the list from the server. */
const kept = new Map<string, Draft | null>();
const over = new Set<string>();
/** Call it when a form was sent (or thrown away): nothing more is saved for that draft. */
export function endDraft(id: unknown) {
  if (typeof id !== 'string' || !id) return;
  over.add(id);
  for (const [kind, x] of kept) if (x?.id === id) kept.set(kind, null);
}

const AWAY = 30 * 60_000;
export function DraftsProvider({ value, children }: { value: Draft[]; children: ReactNode }) {
  // "opened the app": when the portal loads, and when it comes back to the screen after half an hour
  useEffect(() => {
    let left = 0;
    const opened = () => void post({ opened: true }).catch(() => {});
    const h = () => { if (document.visibilityState === 'hidden') left = Date.now(); else if (left && Date.now() - left > AWAY) opened(); };
    opened();
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);
  return <Drafts value={value}>{children}</Drafts>;
}

/** Hands the kept values to the form fields and saves every change. `off`: the form corrects a request that was already sent. */
export function WithDraft({ kind, off, children }: { kind: string; off?: boolean; children: (f: Record<string, string>) => ReactNode }) {
  const list = useContext(Drafts);
  const find = () => (off || !list ? null : kept.has(kind) ? kept.get(kind)! : list.find(x => x.kind === kind && !over.has(x.id)) ?? null);
  const [draft, setDraft] = useState(find); // looked up once: a page refresh must not change a form that is being filled in
  const [id, setId] = useState(() => draft?.id ?? (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : ''));
  if (off || !list || !id) return children({});
  const again = () => { void post({ remove: id }).catch(() => {}); endDraft(id); kept.set(kind, null); setDraft(null); setId(crypto.randomUUID()); };
  return (
    <div key={id}>
      <input type="hidden" name="draft" value={id} />
      <Saver id={id} kind={kind} resumed={!!draft} />
      {draft && <div className="draft-note"><i className="bi bi-clock-history" /><span>We kept what you entered on {fmtDT(draft.updatedAt)}. Please add any files again.</span><button type="button" className="btn btn-sm btn-link" onClick={again}>Start again</button></div>}
      {children(draft?.fields ?? {})}
    </div>
  );
}

function Saver({ id, kind, resumed }: { id: string; kind: string; resumed: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const router = useRouter();
  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    const read = () => { const fd = new FormData(form); return Object.fromEntries(Object.keys(DRAFT_STEPS).flatMap(k => { const v = fd.get(k); return typeof v === 'string' ? [[k, v]] : []; })); };
    let before = read(), last = '', saved = JSON.stringify([before, form.matches(':valid')]), busy = false, any = false;
    if (resumed) void post({ id, kind }).catch(() => {}); // tells the office that the client is back
    const save = async (leaving = false) => {
      if (over.has(id) || (busy && !leaving)) return;
      const now = read(), complete = form.matches(':valid'), text = JSON.stringify([now, complete]);
      if (text === saved) return;
      last = Object.keys(DRAFT_STEPS).findLast(k => now[k] !== before[k]) ?? last;
      busy = true;
      try {
        const r = await post({ id, kind, fields: now, last, complete });
        if (r.ok) { saved = text; before = now; any = true; if (!over.has(id)) kept.set(kind, { id, kind, title: '', fields: now, updatedAt: new Date() }); }
      } catch { /* no connection: the next round tries again */ } finally { busy = false; }
    };
    // looks every two seconds instead of listening: the drop-downs send no events
    const timer = setInterval(() => void save(), 2000);
    const hide = () => { if (document.visibilityState === 'hidden') void save(true); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', hide);
      void save(true).then(() => { if (any && !over.has(id)) router.refresh(); }); // the dashboard shows it at once
    };
  }, [id, kind, resumed, router]);
  return <span ref={ref} hidden />;
}

/** Throws an unfinished request away. */
export function DeleteDraft({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={async () => { setBusy(true); await post({ remove: id }).catch(() => {}); endDraft(id); router.push('/client'); router.refresh(); }}>Delete it</button>;
}
