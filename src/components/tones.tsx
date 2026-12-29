'use client';
/* A tone for every new notification and every new message, in all portals. */
import { useEffect } from 'react';
import type { Role } from '@/lib/format';
import type { Newest } from '@/lib/queries';
import { allowSound, playTones } from './sound';

const KINDS = ['message', 'notification'] as const;

export function Tones({ role }: { role: Role }) {
  useEffect(() => allowSound(), []);
  useEffect(() => {
    const KEY = `ff-tones-${role}`;
    const played = (): Partial<Newest> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };
    let seen: Newest | null = null; // what this page knew at the last check; the first check only takes note, so opening the app is silent
    let ticks = 0, busy = false, gone = false;
    const check = async () => {
      if (busy || (seen && document.visibilityState === 'hidden' && ++ticks % 3)) return; // a page in the background asks less often
      busy = true;
      try {
        const r = await fetch(`/api/newest?role=${role}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
        if (!r.ok || gone) return;
        const now: Newest = await r.json(), before = seen;
        seen = now;
        if (!before || !KINDS.some(k => now[k] > before[k])) return;
        const claim = () => {
          const done = played(), fresh = KINDS.filter(k => now[k] > before[k] && now[k] !== done[k]);
          try { localStorage.setItem(KEY, JSON.stringify({ ...done, ...Object.fromEntries(fresh.map(k => [k, now[k]])) })); } catch { /* storage is blocked: every tab plays */ }
          return fresh;
        };
        void playTones(async () => (navigator.locks ? navigator.locks.request('ff-tones', claim) : claim()));
      } catch { /* no connection: try again next time */ } finally { busy = false; }
    };
    void check();
    const worker = new Worker('/ticker.js');
    worker.onmessage = () => void check();
    return () => { gone = true; worker.terminate(); };
  }, [role]);
  return null;
}
