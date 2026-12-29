'use client';
/* Admin portal: a red bar and a ringtone for every emergency request, until an admin acknowledges it. */
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { acknowledgeEmergency } from '@/actions/portal';
import type { Emergency } from '@/app/api/emergencies/route';
import { ago, code, fmtDT } from '@/lib/format';
import { useToast } from './interactive';
import { send } from './online';
import { allowSound, ringAlarm } from './sound';

/* ---------- which alarms were silenced, shared by all tabs of this browser ---------- */
const KEY = 'ff-emergency-quiet';
const keyOf = (e: Emergency) => `${e.id}@${e.at}`;
const readQuiet = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export function EmergencyAlarm() {
  const [list, setList] = useState<Emergency[]>([]);
  const [quiet, setQuiet] = useState<string[]>([]);
  const [busy, setBusy] = useState(0);
  const [, start] = useTransition();
  const bar = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/emergencies', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (r.ok) setList(await r.json()); else if (r.status === 401) setList([]);
    } catch { /* no connection: keep what is on the screen */ }
  }, []);
  useEffect(() => {
    const sync = () => setQuiet(readQuiet());
    const back = () => { if (document.visibilityState === 'visible') void load(); };
    sync(); void load();
    const worker = new Worker('/ticker.js');
    worker.onmessage = () => void load();
    window.addEventListener('storage', sync);
    document.addEventListener('visibilitychange', back);
    return () => { worker.terminate(); window.removeEventListener('storage', sync); document.removeEventListener('visibilitychange', back); };
  }, [load]);

  const silence = (items: Emergency[]) => {
    const next = [...new Set([...readQuiet(), ...items.map(keyOf)])].slice(-50);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is blocked: quiet on this page only */ }
    setQuiet(next);
  };
  const ringing = list.some(e => e.status !== 'cancelled' && !quiet.includes(keyOf(e)));
  const [held, setHeld] = useState(false); // the browser allows no sound before the first click on the page
  useEffect(() => (ringing ? ringAlarm(setHeld) : undefined), [ringing]);

  useEffect(() => (ringing ? allowSound() : undefined), [ringing]);

  // the bar pushes the whole portal down, pop-ups included, so it never covers a button
  useEffect(() => {
    const el = bar.current, root = document.documentElement;
    if (!el) return;
    const o = new ResizeObserver(() => root.style.setProperty('--alarm-h', `${el.offsetHeight}px`));
    o.observe(el); root.dataset.alarm = '';
    return () => { o.disconnect(); delete root.dataset.alarm; root.style.removeProperty('--alarm-h'); };
  }, [list.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!list.length) return null;
  const open = (e: Emergency) => { silence([e]); router.push(`/admin/requests/${e.id}`); };
  const acknowledge = (e: Emergency) => {
    setBusy(e.id);
    start(async () => {
      const r = await send(() => acknowledgeEmergency(e.id));
      setBusy(0);
      if (r?.error) return toast(r.error, true);
      setList(v => v.filter(x => x.id !== e.id));
      if ('message' in r && r.message) toast(r.message);
    });
  };
  return createPortal(
    <div className="em-bar" ref={bar} role="alert">
      <div className="em-list">{list.map(e => (
        <div className="em-row" key={keyOf(e)}>
          <span className={`em-ic ${ringing ? 'on' : ''}`} aria-hidden="true"><i className="bi bi-exclamation-octagon-fill" /></span>
          <div className="em-text">
            <b>Emergency from {e.client}</b>
            <span>{e.service} · {code(e.id)} · Sent {fmtDT(e.at)} ({ago(e.at)}){e.status === 'cancelled' && ' · Cancelled'}</span>
          </div>
          <div className="em-btns">
            <button type="button" className="btn btn-sm em-open" onClick={() => open(e)}>Open request</button>
            <button type="button" className="btn btn-sm em-ack" disabled={busy === e.id} onClick={() => acknowledge(e)}>{busy === e.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check2" /> Acknowledge</>}</button>
          </div>
        </div>
      ))}</div>
      {ringing && (held
        ? <div className="em-sound"><i className="bi bi-volume-mute-fill" /> The browser is holding the sound back. Click anywhere to hear it.</div>
        : <button type="button" className="em-sound" onClick={() => silence(list)}><i className="bi bi-volume-up-fill" /> Stop the sound</button>)}
    </div>,
    document.body,
  );
}
