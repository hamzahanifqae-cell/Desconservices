/* Whether the server can be reached. "navigator.onLine" alone is not enough: a phone can have Wi-Fi bars and no internet. */
let online = true;
/** True once the live site is newer than the page that is open. */
let outdated = false;
let liveBuild = '';
const listeners = new Set<() => void>();
const set = (v: boolean) => { if (v !== online) { online = v; listeners.forEach(l => l()); } };

export const isOnline = () => online;
export const isOutdated = () => outdated;
export function watchOutdated(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }
export function watchOnline(cb: () => void) {
  const off = () => set(false), on = () => { void reachable(); };
  listeners.add(cb); window.addEventListener('offline', off); window.addEventListener('online', on);
  return () => { listeners.delete(cb); window.removeEventListener('offline', off); window.removeEventListener('online', on); };
}
export async function reachable() {
  try {
    const r = await fetch('/api/ping', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const live = r.headers.get('X-App-Build');
    if (live) liveBuild = live;
    if (live && (live !== process.env.APP_BUILD) !== outdated) { outdated = !outdated; listeners.forEach(l => l()); }
    set(r.ok);
  } catch { set(false); }
  return online;
}

/** Opened from its own icon (phone or laptop), not in a browser tab. */
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone;

/* A browser tab gets a new version by itself, but never while something on the page is being filled in. */
const touched = new Set<Element>();
export function watchForms() {
  const note = (e: Event) => {
    const t = e.target as Element, form = t.closest('form');
    if (form ? !form.matches('[role=search], [action^="/"]') : e.type === 'input') touched.add(form ?? t); // searches are not work to protect
  };
  document.addEventListener('input', note, true); document.addEventListener('pointerdown', note, true); // pointerdown: signatures and stars
  return () => { document.removeEventListener('input', note, true); document.removeEventListener('pointerdown', note, true); };
}
export function updateTab() {
  touched.forEach(el => { if (!el.isConnected) touched.delete(el); });
  if (isInstalled() || touched.size || document.activeElement?.matches('input, textarea, select')) return;
  try {
    if (sessionStorage.getItem('ff-updated') === liveBuild) return; // once per version, so it can never loop
    sessionStorage.setItem('ff-updated', liveBuild);
  } catch { return; }
  location.reload();
}

/** Runs a server action; a lost connection becomes a message instead of breaking the page, so typed text stays. */
export async function send<T extends { error?: string }>(run: () => Promise<T>): Promise<T | { error: string }> {
  try { return await run(); } catch (e) {
    if (String((e as { digest?: unknown })?.digest ?? '').startsWith('NEXT_')) throw e; // redirects travel as errors
    void reachable();
    return { error: 'This was not sent. Check your connection and try again.' };
  }
}
