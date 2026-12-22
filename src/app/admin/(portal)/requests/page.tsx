import Link from 'next/link';
import { getCatalog, getEmployees, getRequests } from '@/lib/queries';
import { ACTIVE_WORK, OPEN, ago, codeSearchText, photoUrl } from '@/lib/format';
import { Avatar, ClientCell, EmptyRow, ReceivedCell, RequestCell, RequestItem, SlaChip, SlaClock, Stars, StatusBadge, Urgency } from '@/components/ui';
import { AssignButton } from '@/components/forms';

export const metadata = { title: 'Requests' };
const TABS: [string, string, (r: Awaited<ReturnType<typeof getRequests>>[number]) => boolean][] = [
  ['all', 'All', () => true], ['new', 'Unassigned', r => ['new', 'review'].includes(r.status)], ['custom', 'Custom', r => r.custom],
  ['emergency', 'Emergency', r => r.urgency === 'Emergency' && OPEN.includes(r.status)], ['progress', 'In progress', r => ACTIVE_WORK.includes(r.status)],
  ['done', 'Completed', r => ['completed', 'closed'].includes(r.status)],
];

/** The client's stars and comment, for the Completed list. The full review is on the request's own page. */
function Review({ r }: { r: Awaited<ReturnType<typeof getRequests>>[number] }) {
  if (!r.rating) return <span className="small text-muted">{r.status === 'completed' ? 'Waiting for client' : 'No review'}</span>;
  return <div className="rv-cell"><div className="cl-rating"><Stars value={r.rating} /><span>{r.rating}/5</span></div>{r.ratingComment && <div className="rv-text" title={r.ratingComment}>“{r.ratingComment}”</div>}</div>;
}

export default async function Requests({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab = 'all', q = '' } = await searchParams;
  const [R, E, catalog] = await Promise.all([getRequests(), getEmployees(), getCatalog()]);
  const f = TABS.find(t => t[0] === tab) ?? TABS[0];
  const done = f[0] === 'done'; // nothing to assign here, so the last column shows the review
  const clock = done ? 'd-none d-xxl-table-cell' : undefined; // makes room for the review on small laptops
  const needle = q.trim().toLowerCase();
  // the search runs first, so the tab numbers count only what it found
  const found = R.filter(r => !needle || `${codeSearchText(r.id)} ${r.title} ${r.client.name} ${r.plant.name} ${r.plant.city} ${r.team.map(t => t.name).join(' ')}`.toLowerCase().includes(needle));
  const rows = found.filter(f[2]);
  const cats = catalog.map(c => ({ id: c.id, name: c.name }));
  return (
    <div className="card">
      <div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">{TABS.map(([id, l, fn]) => (
          <li className="nav-item" key={id}><Link className={`nav-link py-1 ${tab === id ? 'active' : 'text-dark'}`} href={`/admin/requests?tab=${id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}>{l} <span className="badge bg-light text-dark">{found.filter(fn).length}</span></Link></li>
        ))}</ul>
        <form className="ms-auto" action="/admin/requests"><input type="hidden" name="tab" value={tab} /><input className="form-control form-control-sm" style={{ maxWidth: 260 }} key={q} name="q" defaultValue={q} placeholder="Search ID, client, city, employee" /></form>
      </div>
      <ul className="app-items d-lg-none">
        {rows.map(r => (
          <RequestItem key={r.id} href={`/admin/requests/${r.id}`} title={r.title} sub={`${r.code} · ${r.client.name} · ${r.plant.city}`} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency={r.urgency} tags={OPEN.includes(r.status) && !r.assignedAt ? <SlaChip {...r} /> : null}>
            {r.team.length > 0 && <div className="app-item-line"><span className="cr-team">{r.team.slice(0, 3).map(t => <Avatar key={t.id} name={t.name} photo={photoUrl(t)} size="sm" />)}</span>{r.team[0].name}{r.team.length > 1 && ` +${r.team.length - 1} more`}</div>}
            {done && <div className="app-item-line"><Review r={r} /></div>}
            {['new', 'review'].includes(r.status) && <div className="app-item-acts"><AssignButton declined={r.declinedBy} className="btn btn-primary" label="Assign" requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} current={r.team.map(t => t.id)} employees={E} categories={cats} /></div>}
          </RequestItem>
        ))}
        {!rows.length && <li className="empty-state"><i className="bi bi-inbox" />No requests match.</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th>ID</th><th>Request</th><th>Client / plant</th><th>Received</th><th>Urgency</th><th className={clock}>Response clock</th><th>Assigned</th><th>Status</th>{done ? <th>Client review</th> : <th />}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={`req-row urg-row-${r.urgency}`}>
              <td className="fw-semibold"><Link href={`/admin/requests/${r.id}`}>{r.code}</Link></td>
              <td><RequestCell serviceId={r.serviceId} categoryId={r.category?.id} href={`/admin/requests/${r.id}`} title={r.title} code={r.category?.name ?? 'Custom'} icon={r.category?.icon} color={r.category?.color} custom={r.custom} /></td>
              <td><ClientCell name={r.client.name} sub={r.plant.name} icon="bi-buildings" /></td>
              <td><ReceivedCell at={r.createdAt} by={r.requestedBy} /></td>
              <td><Urgency u={r.urgency} /></td><td className={clock}><SlaClock {...r} /></td>
              <td>{r.team.length ? <span className="d-inline-flex align-items-center gap-1" title={r.team.map(t => t.name).join(', ')}>{r.team.slice(0, 3).map(t => <Avatar key={t.id} name={t.name} photo={photoUrl(t)} size="sm" />)}{r.team.length > 3 && <span className="small text-muted">+{r.team.length - 3}</span>}</span> : <span className="text-muted small">—</span>}</td>
              <td><StatusBadge status={r.status} /></td>
              {done ? <td><Review r={r} /></td> : <td className="text-end">{['new', 'review'].includes(r.status) && <AssignButton declined={r.declinedBy} className="btn btn-sm btn-primary" label="Assign" requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} current={r.team.map(t => t.id)} employees={E} categories={cats} />}</td>}
            </tr>
          ))}
          {!rows.length && <EmptyRow cols={9} text="No requests match." />}
        </tbody>
      </table></div>
    </div>
  );
}
