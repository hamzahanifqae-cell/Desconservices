import Link from 'next/link';
import { requireEmployee } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { EmptyRow, Stars } from '@/components/ui';
import { ServiceLogo } from '@/components/service-logos';
import { myJobs } from '@/components/employee';

export const metadata = { title: 'Job history' };

export default async function History() {
  const e = await requireEmployee();
  const J = (await myJobs(e.id)).filter(r => r.status === 'closed').sort((a, b) => +b.preferredDate - +a.preferredDate);
  return (
    <div className="card"><div className="card-header">Completed jobs</div>
      <div className="table-responsive"><table className="table mb-0 align-middle">
        <thead><tr><th>ID</th><th>Job</th><th>Client</th><th>Date</th><th>Client rating</th><th>Comment</th></tr></thead>
        <tbody>{J.map(r => <tr key={r.id}><td className="fw-semibold"><Link href={`/employee/jobs/${r.id}`}>{r.code}</Link></td><td><div className="req-cell"><ServiceLogo serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color ?? '#7367f0'} size={36} className="req-logo" /><span className="req-title">{r.title}</span></div></td><td>{r.client.name}</td><td>{fmtDate(r.preferredDate)}</td><td>{r.rating ? <><Stars value={r.rating} /> {r.rating}</> : '—'}</td><td className="small text-muted">{r.ratingComment}</td></tr>)}
          {!J.length && <EmptyRow cols={6} text="No completed jobs yet." />}</tbody>
      </table></div>
    </div>
  );
}
