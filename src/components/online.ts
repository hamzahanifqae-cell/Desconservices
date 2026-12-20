/* Whether the server can be reached. "navigator.onLine" alone is not enough: a phone can have Wi-Fi bars and no internet. */
let online = true;
const listeners = new Set<() => void>();
const set = (v: boolean) => { if (v !== online) { online = v; listeners.forEach(l => l()); } };

export const isOnline = () => online;
export function watchOnline(cb: () => void) {
  const off = () => set(false), on = () => { void reachable(); };
  listeners.add(cb); window.addEventListener('offline', off); window.addEventListener('online', on);
  return () => { listeners.delete(cb); window.removeEventListener('offline', off); window.removeEventListener('online', on); };
}
export async function reachable() {
  try { set((await fetch('/api/ping', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).ok); } catch { set(false); }
  return online;
}

/** Runs a server action; a lost connection becomes a message instead of breaking the page, so typed text stays. */
export async function send<T extends { error?: string }>(run: () => Promise<T>): Promise<T | { error: string }> {
  try { return await run(); } catch (e) {
    if (String((e as { digest?: unknown })?.digest ?? '').startsWith('NEXT_')) throw e; // redirects travel as errors
    void reachable();
    return { error: 'This was not sent. Check your connection and try again.' };
  }
}
