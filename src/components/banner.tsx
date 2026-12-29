/* The offer banner as clients see it. Also the preview on the office's Banner page. */
import Link from 'next/link';

export function OfferBanner({ title, description, percent, upTo, preview }: { title: string; description: string; percent: number | null; upTo: boolean; preview?: boolean }) {
  return (
    <section className="offer mb-4" aria-label="Offer">
      {percent && <div className="offer-pct">{upTo && <small>Up to</small>}<b>{percent}%</b><small>off</small></div>}
      <div className="offer-text"><h3>{title}</h3>{description && <p>{description}</p>}</div>
      {preview ? <span className="btn btn-hero" aria-hidden="true">See services</span> : <Link href="/client/services" className="btn btn-hero">See services</Link>}
    </section>
  );
}
