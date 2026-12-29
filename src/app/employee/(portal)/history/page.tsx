import Link from 'next/link';
import { requireEmployee } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { EmptyRow, RequestItem, Stars } from '@/components/ui';
import { ServiceLogo } from '@/components/service-logos';
import { myJobs } from '@/components/employee';

export const metadata = { title: 'Job history' };

export default async function History() {
  const e = await requireEmployee();
  const J = (await myJobs(e.id)).all.filter(r => r.status === 'closed').sort((a, b) => +b.preferredDate - +a.preferredDate);
  return (
    <div className="card"><div className="card-header">Completed jobs</div>
      <ul className="app-items d-lg-none">
        {J.map(r => <RequestItem key={r.id} href={`/employee/jobs/${r.id}`} title={r.title} sub={`${r.code} · ${r.client.name} · ${fmtDate(r.preferredDate)}`} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency="Normal"
          tags={r.rating ? <span className="app-item-note"><i className="bi bi-star-fill" /> {r.rating}/5</span> : null}>{r.ratingComment && <div className="app-item-line">“{r.ratingComment}”</div>}</RequestItem>)}
        {!J.length && <li className="empty-state"><i className="bi bi-inbox" />No completed jobs yet.</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table mb-0 align-middle">
        <thead><tr><th>ID</th><th>Job</th><th>Client</th><th>Date</th><th>Client rating</th><th>Comment</th></tr></thead>
        <tbody>{J.map(r => <tr key={r.id}><td className="fw-semibold"><Link href={`/employee/jobs/${r.id}`}>{r.code}</Link></td><td><div className="req-cell"><ServiceLogo serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color ?? 'var(--primary)'} size={36} className="req-logo" /><span className="req-title">{r.title}</span></div></td><td>{r.client.name}</td><td>{fmtDate(r.preferredDate)}</td><td>{r.rating ? <><Stars value={r.rating} /> {r.rating}</> : '—'}</td><td className="small text-muted">{r.ratingComment}</td></tr>)}
          {!J.length && <EmptyRow cols={6} text="No completed jobs yet." />}</tbody>
      </table></div>
    </div>
  );
}
