/* The offer banner as clients see it: one line whose text moves by itself. Also the preview on the office's Banner page. */
import Link from 'next/link';

export function OfferBanner({ title, description, percent, upTo, preview }: { title: string; description: string; percent: number | null; upTo: boolean; preview?: boolean }) {
  const text = description.replace(/\s+/g, ' ').trim();
  const item = title.length + text.length + 6, times = Math.ceil(240 / item); // one half must be wider than the widest screen
  const go = <><span>See services</span><i className="bi bi-chevron-right" /></>; // phones show only the arrow
  return (
    <section className={`offer mb-4${preview ? '' : ' offer-top'}`} aria-label="Offer">
      {percent && <div className="offer-pct">{upTo && !/\bflat\b/i.test(title) && <small>Up to</small>}{/* never next to a heading that says flat */}<b>{percent}%</b><small>off</small></div>}
      <div className="offer-text">
        {/* two equal halves; sliding by one half and starting again looks endless. Only the first text is read out. */}
        <div className="offer-run" style={{ animationDuration: `${Math.round(item * times * 0.16)}s` }}>
          {[0, 1].map(half => <div key={half} className="offer-half">{Array.from({ length: times }, (_, i) => (
            <span key={i} className="offer-item" aria-hidden={half + i > 0 || undefined}><b>{title}</b>{text && <span>{text}</span>}</span>
          ))}</div>)}
        </div>
      </div>
      {preview ? <span className="btn btn-hero" aria-hidden="true">{go}</span> : <Link href="/client/services" className="btn btn-hero">{go}</Link>}
    </section>
  );
}

/** The whole offer in words, at the top of the services page. */
export const OfferNote = ({ title, description }: { title: string; description: string }) => (
  <section className="offer-note mb-4" aria-label="Offer"><i className="bi bi-tag-fill" /><div><b>{title}</b>{description && <p>{description}</p>}</div></section>
);
