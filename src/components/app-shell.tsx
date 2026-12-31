'use client';
/* Everything that makes the portals feel like an app on a phone: title bar, bottom tabs, "More" sheet, install offer and offline notice. */
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { code, initials } from '@/lib/format';
import { Modal, useLayoutChange, useTheme, type NavItem } from './interactive';
import { isInstalled, isOnline, isOutdated, watchOnline, watchOutdated } from './online';
import { BackLink, useKeepPlace } from './back';
import { Brand } from './ui';

const isActive = (path: string, href: string, home: string) => path === href || (href !== home && path.startsWith(href + '/'));

/** Left side of the phone's title bar: the logo on the first page, otherwise the page name with a back button on detail pages. */
export function AppTitle({ nav }: { nav: NavItem[] }) {
  const path = usePathname();
  const home = nav[0].href;
  if (path === home) return <Link href={home} className="brand app-title d-lg-none"><Brand /><h1 className="visually-hidden">{nav[0].label}</h1></Link>;
  const hit = nav.find(n => isActive(path, n.href, home));
  const id = path.match(/\/(\d+)$/)?.[1];
  const back = hit && path !== hit.href ? hit.href : home;
  return (
    <div className="app-title d-lg-none">
      {(id || !hit) && <BackLink href={back} className="icon-btn app-back" label="Back"><i className="bi bi-chevron-left" /></BackLink>}
      <h1>{id ? code(Number(id)) : hit?.short ?? hit?.label ?? nav[0].label}</h1>
    </div>
  );
}

export type Account = { name: string; sub: string; photo?: string | null; logoutAction: () => Promise<void>; findJob?: boolean };

export function AppTabs({ nav, quick, account }: { nav: NavItem[]; quick?: ReactNode; account: Account }) {
  const path = usePathname();
  const [sheet, setSheet] = useState<'more' | 'quick' | null>(null);
  const close = useCallback(() => setSheet(null), []);
  useEffect(close, [path, close]);
  // These menus are for phones only. A form opened from one keeps what was typed: the menu then closes after the form.
  const closeAlone = useCallback(() => { if (document.querySelectorAll('.ff-modal').length <= 1) close(); }, [close]);
  useLayoutChange(!!sheet, laptop => { if (laptop) closeAlone(); });
  useEffect(() => {
    const h = () => { if (matchMedia('(min-width: 992px)').matches) closeAlone(); };
    window.addEventListener('ff-modal-closed', h);
    return () => window.removeEventListener('ff-modal-closed', h);
  }, [closeAlone]);
  const home = nav[0].href, tabs = nav.filter(n => n.tab), rest = nav.filter(n => !n.tab);
  const inMore = rest.some(n => isActive(path, n.href, home));
  const tab = (n: NavItem) => {
    const on = isActive(path, n.href, home);
    return (
      <Link key={n.href} href={n.href} className={`app-tab ${on ? 'on' : ''}`} aria-current={on ? 'page' : undefined}
        onClick={e => { if (path === n.href) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}>
        <span className="app-tab-ic"><i className={`bi ${n.icon}`} />{!!n.badge && <span className="dot">{n.badge > 99 ? '99+' : n.badge}</span>}</span>{n.tab}
      </Link>
    );
  };
  const before = quick ? tabs.slice(0, 2) : tabs, after = quick ? tabs.slice(2) : [];
  return (
    <>
      <nav className="app-tabs d-lg-none" aria-label="Main">
        {before.map(tab)}
        {quick && <button type="button" className="app-tab app-tab-plus" aria-label="New request" aria-haspopup="dialog" onClick={() => setSheet('quick')}><span><i className="bi bi-plus-lg" /></span></button>}
        {after.map(tab)}
        <button type="button" className={`app-tab ${inMore ? 'on' : ''}`} aria-haspopup="dialog" onClick={() => setSheet('more')}><span className="app-tab-ic"><i className="bi bi-list" /></span>More</button>
      </nav>
      {sheet === 'quick' && <Modal title="What do you need?" onClose={close}><div className="modal-body app-quick">{quick}</div></Modal>}
      {sheet === 'more' && <Modal title="More" onClose={close}><More nav={rest} path={path} home={home} account={account} close={close} /></Modal>}
    </>
  );
}

function More({ nav, path, home, account, close }: { nav: NavItem[]; path: string; home: string; account: Account; close: () => void }) {
  const { dark, toggle } = useTheme();
  return (
    <div className="modal-body app-more">
      <div className="app-me">
        <span className="ub-avatar">{initials(account.name)}{account.photo && <img src={account.photo} alt="" />}<span className="ub-status" title="Online" /></span>
        <div className="min-w-0"><b>{account.name}</b><span>{account.sub}</span></div>
      </div>
      <div className="app-list">
        {nav.map(n => (
          <Link key={n.href} href={n.href} className={isActive(path, n.href, home) ? 'on' : ''} onClick={close}>
            <i className={`bi ${n.icon}`} />{n.label}{!!n.badge && <span className="badge rounded-pill bg-danger">{n.badge}</span>}<i className="bi bi-chevron-right" />
          </Link>
        ))}
        {account.findJob && <button type="button" onClick={() => { close(); window.dispatchEvent(new Event('ff-search')); }}><i className="bi bi-search" />Find a job by number<i className="bi bi-chevron-right" /></button>}
        <InstallRow />
        <button type="button" role="switch" aria-checked={dark} onClick={toggle}><i className={`bi ${dark ? 'bi-sun' : 'bi-moon-stars'}`} />Dark mode<span className={`ub-switch ${dark ? 'on' : ''}`} aria-hidden="true"><span /></span></button>
      </div>
      <form action={account.logoutAction} className="app-list"><button className="app-signout"><i className="bi bi-box-arrow-right" />Sign out</button></form>
    </div>
  );
}

/* ---------- install on the phone ---------- */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global { interface Window { ffInstall?: InstallEvent } }

const watchInstall = (cb: () => void) => {
  const mq = matchMedia('(display-mode: standalone)');
  window.addEventListener('ff-install', cb); window.addEventListener('appinstalled', cb); mq.addEventListener('change', cb);
  return () => { window.removeEventListener('ff-install', cb); window.removeEventListener('appinstalled', cb); mq.removeEventListener('change', cb); };
};
type How = 'button' | 'ios' | 'menu' | 'none';
const installWay = (): How => {
  if (isInstalled()) return 'none';
  if (window.ffInstall) return 'button';
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(navigator.userAgent) ? 'menu' : 'none';
};

function useInstall() {
  const way = useSyncExternalStore<How>(watchInstall, installWay, () => 'none');
  const [steps, setSteps] = useState(false);
  const closeSteps = useCallback(() => setSteps(false), []);
  useLayoutChange(steps, closeSteps);
  const install = async () => {
    const e = window.ffInstall;
    if (!e) return setSteps(true);
    window.ffInstall = undefined; // the browser allows each offer to be used once
    await e.prompt();
    await e.userChoice;
    window.dispatchEvent(new Event('ff-install'));
  };
  const list: ReactNode[] = way === 'ios'
    ? [<>Tap <b>Share</b> <i className="bi bi-box-arrow-up" /> in your browser</>, <>Choose <b>Add to Home Screen</b> <i className="bi bi-plus-square" /></>, <>Tap <b>Add</b></>]
    : [<>Open your browser&apos;s menu <i className="bi bi-three-dots-vertical" /></>, <>Choose <b>Install app</b> or <b>Add to Home screen</b></>, <>Tap <b>Install</b></>];
  const guide = steps && (
    <Modal title="Add the app to your phone" onClose={closeSteps}>
      <div className="modal-body"><ol className="app-steps">{list.map((s, i) => <li key={i}><span>{s}</span></li>)}</ol></div>
      <div className="modal-footer"><button type="button" className="btn btn-primary" onClick={closeSteps}>Got it</button></div>
    </Modal>
  );
  return { way, install, guide };
}

function InstallRow() {
  const { way, install, guide } = useInstall();
  if (way === 'none') return null;
  return <><button type="button" onClick={install}><i className="bi bi-phone" />Install the app<i className="bi bi-chevron-right" /></button>{guide}</>;
}

/** Offer on the first page, until the app is installed or the person closes it. */
export function InstallCard({ home }: { home: string }) {
  const path = usePathname();
  const { way, install, guide } = useInstall();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(localStorage.getItem('ff-install-hidden') === '1'); } catch { /* storage is blocked: keep it hidden */ } }, []);
  if (path !== home || way === 'none' || hidden) return null;
  return (
    <div className="app-install d-lg-none">
      <img src="/icon-192.png" alt="" width={44} height={44} />
      <div><b>Get the app</b><span>Opens full screen, straight from your home screen.</span></div>
      <button type="button" className="btn btn-primary btn-sm" onClick={install}>Install</button>
      <button type="button" className="app-install-x" aria-label="Not now" onClick={() => { localStorage.setItem('ff-install-hidden', '1'); setHidden(true); }}><i className="bi bi-x-lg" /></button>
      {guide}
    </div>
  );
}

/* ---------- a newer version of the site is live ---------- */
/** Only in the installed app, on pages opened before an update (<AutoRefresh> does the checking, and updates browser tabs by itself). Closing it hides it for ten minutes. */
export function UpdateBanner() {
  const outdated = useSyncExternalStore(watchOutdated, () => isOutdated() && isInstalled(), () => false);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!hidden) return;
    const t = setTimeout(() => setHidden(false), 10 * 60_000);
    return () => clearTimeout(t);
  }, [hidden]);
  return (
    <div role="status">
      {outdated && !hidden && (
        <div className="app-update">
          <i className="bi bi-arrow-repeat" aria-hidden="true" />
          <div><b>A new version is ready</b><span>Finish typing, then tap Update.</span></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => { setBusy(true); location.reload(); }}>{busy ? 'Updating…' : 'Update'}</button>
          <button type="button" className="app-install-x" aria-label="Later" onClick={() => setHidden(true)}><i className="bi bi-x-lg" /></button>
        </div>
      )}
    </div>
  );
}

/* ---------- once per page load ---------- */
export function AppSetup() {
  const path = usePathname();
  const online = useSyncExternalStore(watchOnline, isOnline, () => true);
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {}); }, []);
  useKeepPlace();
  // The installed app stays upright on phones; tablets may still turn. Browsers and iPhones refuse this, so there .turn-back covers a turned page.
  useEffect(() => {
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (isInstalled()) o?.lock?.(Math.min(screen.width, screen.height) < 600 ? 'portrait' : 'any').catch(() => {});
  }, []);
  // someone moving around with a keyboard sees which button they are on; a tap ends it
  useEffect(() => {
    const root = document.documentElement;
    const key = (e: KeyboardEvent) => { if (e.key === 'Tab' || e.key?.startsWith('Arrow')) root.dataset.keys = ''; };
    const tap = () => { delete root.dataset.keys; };
    window.addEventListener('keydown', key, true); window.addEventListener('pointerdown', tap, true);
    return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('pointerdown', tap, true); };
  }, []);
  // data-kb: the phone's keyboard is open, because it took a part of the screen's height while someone types. Then the bars at the bottom are out of the way.
  useEffect(() => {
    const v = window.visualViewport, root = document.documentElement;
    if (!v) return;
    const height = () => v.height * v.scale; // the same while zoomed in
    const typing = () => document.activeElement?.matches('textarea, input:not([type=checkbox], [type=radio], [type=file], [type=button], [type=submit])');
    let width = innerWidth, full = height(), left = 0;
    const check = () => {
      const h = height(), open = 'kb' in root.dataset;
      if (innerWidth !== width) { width = innerWidth; full = open ? h + 160 : h; } // turned: the full height is not known yet
      full = Math.max(full, h);
      if (full - h <= 150) delete root.dataset.kb; // the address bar takes less than this
      else if (open || typing()) root.dataset.kb = ''; // it stays until the keyboard has gone, also when a button is pressed
    };
    // nobody types any more: a screen that is still smaller was made smaller (two apps side by side)
    const leave = () => { clearTimeout(left); left = window.setTimeout(() => { if (!typing()) { full = height(); delete root.dataset.kb; } }, 1000); };
    v.addEventListener('resize', check); document.addEventListener('focusout', leave);
    return () => { clearTimeout(left); v.removeEventListener('resize', check); document.removeEventListener('focusout', leave); delete root.dataset.kb; };
  }, []);
  // the phone's status bar takes the colour of the title bar
  useEffect(() => {
    const paint = () => document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', document.documentElement.getAttribute('data-bs-theme') === 'dark' ? '#172331' : '#ffffff'));
    paint();
    const o = new MutationObserver(paint);
    o.observe(document.documentElement, { attributeFilter: ['data-bs-theme'] });
    return () => o.disconnect();
  }, [path]);
  return <div role="status">{!online && <div className="app-offline"><i className="bi bi-wifi-off" /> No connection. You are seeing the last loaded information.</div>}</div>;
}
