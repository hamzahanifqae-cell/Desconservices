import Link from 'next/link';
import { AuthBackground } from '@/components/ui';

export const metadata = { title: 'Page not found' };

/* Vuexy-style "misc" error page. Shown for unknown addresses and whenever a page calls notFound()
   (e.g. a request that was cancelled, reassigned or belongs to another account). */
export default function NotFound() {
  return (
    <div className="vx-misc">
      <AuthBackground />
      <Link href="/" className="brand vx-auth-logo"><span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span>Descon<b>services</b></span></Link>
      <div className="vx-misc-inner">
        <h2 className="vx-misc-title">Page Not Found <span aria-hidden="true">⚠️</span></h2>
        <p className="vx-misc-text">We couldn&rsquo;t find the page you are looking for. The link may be wrong, or the request was cancelled, reassigned or belongs to another account.</p>
        <div className="vx-misc-actions">
          <Link href="/client" className="btn btn-primary"><i className="bi bi-buildings" /> Client portal</Link>
          <Link href="/employee" className="btn btn-outline-primary"><i className="bi bi-person-gear" /> Employee portal</Link>
          <Link href="/admin" className="btn btn-outline-primary"><i className="bi bi-speedometer2" /> Admin portal</Link>
        </div>
        <div className="vx-misc-art" aria-hidden="true">
          <span className="vx-404">4<span className="vx-404-gear"><i className="bi bi-gear-wide-connected" /></span>4</span>
          <span className="vx-misc-tool t1"><i className="bi bi-wrench-adjustable" /></span>
          <span className="vx-misc-tool t2"><i className="bi bi-gear-fill" /></span>
          <span className="vx-misc-tool t3"><i className="bi bi-lightning-charge-fill" /></span>
        </div>
      </div>
      <div className="vx-misc-wave" aria-hidden="true" />
    </div>
  );
}
