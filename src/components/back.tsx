'use client';
/* Where each page was scrolled to. A link opens the next page at its top; Back and Forward return to the same place. */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const places = new Map<string, number>(); // address → how far down it was
let cameFrom: string | null = null; // the page whose link opened this one, so it is one step back in the history
const address = () => location.pathname + location.search;
const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });

/** Used once for the whole app. The browser alone can't do this: after an automatic refresh the page behind Back loads again, and the short loading page makes it lose its place. */
export function useKeepPlace() {
  const path = usePathname();
  const shown = useRef(path), popped = useRef<{ path: string; top: number } | null>(null), stop = useRef<(() => void) | null>(null);
  useEffect(() => {
    const save = () => { if (location.pathname === shown.current && !stop.current) places.set(address(), scrollY); };
    const pop = () => { popped.current = { path: location.pathname, top: places.get(address()) ?? 0 }; };
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('popstate', pop);
    return () => { window.removeEventListener('scroll', save); window.removeEventListener('popstate', pop); stop.current?.(); };
  }, []);
  useLayoutEffect(() => {
    if (shown.current === path) return;
    const from = shown.current, back = popped.current?.path === path ? popped.current : null;
    shown.current = path; popped.current = null; stop.current?.();
    cameFrom = back ? null : from;
    if (!back) { if (!location.hash) jump(0); return; }
    if (!back.top) return;
    // stay on that place until the real page has replaced the loading page, unless the person scrolls first
    let frame = 0, ready = 0;
    const input = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const end = () => { cancelAnimationFrame(frame); clearTimeout(limit); input.forEach(e => window.removeEventListener(e, end)); stop.current = null; };
    const step = () => {
      if (Math.abs(scrollY - back.top) > 1) jump(back.top);
      if (!document.querySelector('.ff-content .skel') && ++ready > 5) end(); else frame = requestAnimationFrame(step);
    };
    const limit = setTimeout(end, 15000);
    input.forEach(e => window.addEventListener(e, end, { passive: true }));
    stop.current = end;
    step();
  }, [path]);
}

/** A Back link inside the app. When its page is the one just left, it goes back to the same place in it; otherwise it opens it like any link. */
export function BackLink({ href, className, label, children }: { href: string; className: string; label?: string; children: ReactNode }) {
  const router = useRouter();
  return <Link href={href} className={className} aria-label={label} onClick={e => { if (cameFrom === href && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); router.back(); } }}>{children}</Link>;
}
