import Link from 'next/link';
import { TERMS, TERMS_VERSION } from '@/lib/emergency';
import { fmtDate } from '@/lib/format';
import { Brand } from '@/components/ui';

export const metadata = { title: 'Terms and conditions' };

/** Opened from the emergency form. Anyone may read it, also without signing in. */
export default function Terms() {
  return (
    <main className="terms-page">
      <Link href="/client" className="brand"><Brand /></Link>
      <div className="card"><div className="card-body p-4">
        <h1>Terms and conditions</h1>
        <div className="small text-muted">Last changed {fmtDate(TERMS_VERSION)}</div>
        {TERMS.map(s => <section key={s.title}><h2>{s.title}</h2><ol>{s.items.map(t => <li key={t}>{t}</li>)}</ol></section>)}
      </div></div>
    </main>
  );
}
