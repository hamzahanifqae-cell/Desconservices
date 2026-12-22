import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { schema as s } from '@/db';
import { requireClient } from '@/lib/auth';
import { getRequests } from '@/lib/queries';
import { OPEN, codeSearchText, fmtDate, photoUrl } from '@/lib/format';
import { Avatar, MiniProgress, RequestItem, ReceivedCell, RequestCell, StatusBadge, Urgency } from '@/components/ui';

export const metadata = { title: 'My requests' };
type Row = Awaited<ReturnType<typeof getRequests>>[number];
const TABS: [string, string, (r: Row) => boolean][] = [
  ['all', 'All', () => true], ['active', 'Active', r => OPEN.includes(r.status)], ['signoff', 'Waiting sign-off', r => r.status === 'completed'], ['closed', 'Closed', r => ['closed', 'cancelled'].includes(r.status)],
];

export default async function ClientRequests({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab = 'all', q = '' } = await searchParams;
  const c = await requireClient();
  const mine = await getRequests(eq(s.requests.clientId, c.id));
  const f = TABS.find(t => t[0] === tab) ?? TABS[0];
  const needle = q.trim().toLowerCase();
  // the search runs first, so the tab numbers count only what it found
  const found = mine.filter(r => !needle || `${codeSearchText(r.id)} ${r.title} ${r.category?.name ?? ''} ${r.plant.name} ${r.plant.city} ${r.team.map(t => t.name).join(' ')}`.toLowerCase().includes(needle));
  const rows = found.filter(f[2]);
  const signoff = mine.filter(r => r.status === 'completed').length;
  return (
    <div className="card">
      <div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">{TABS.map(([id, l, fn]) => {
          const n = found.filter(fn).length;
          return <li className="nav-item" key={id}><Link className={`nav-link py-1 ${tab === id ? 'active' : 'text-dark'}`} href={`/client/requests?tab=${id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}>{l} <span className={`badge ${id === 'signoff' && n ? 'bg-warning text-white' : 'bg-light text-dark'}`}>{n}</span></Link></li>;
        })}</ul>
        <div className="d-flex gap-2 ms-auto align-items-center">
          <form action="/client/requests"><input type="hidden" name="tab" value={tab} /><div className="wf-search"><i className="bi bi-search" /><input key={q} name="q" defaultValue={q} placeholder="Search ID, service, plant" /></div></form>
          <Link href="/client/services" className="btn btn-primary btn-sm text-nowrap d-none d-lg-inline-flex"><i className="bi bi-plus-lg" /> New request</Link>
        </div>
      </div>
      {signoff > 0 && tab !== 'signoff' && (
        <div className="cr-signoff"><i className="bi bi-pen" /><span><b>{signoff} {signoff === 1 ? 'job is' : 'jobs are'} done</b> and waiting for your sign-off and rating.</span><Link href="/client/requests?tab=signoff" className="btn btn-sm btn-warning ms-auto">Review now</Link></div>
      )}
      <ul className="app-items d-lg-none">
        {rows.map(r => (
          <RequestItem key={r.id} href={`/client/requests/${r.id}`} title={r.title} sub={`${r.code} · ${r.plant.name}`} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency={r.urgency}>
            {OPEN.includes(r.status) && <MiniProgress status={r.status} />}
            {OPEN.includes(r.status) && (r.team.length
              ? <div className="app-item-line"><span className="cr-team">{r.team.slice(0, 3).map(t => <Avatar key={t.id} name={t.name} photo={photoUrl(t)} size="sm" />)}</span>{r.team[0].name}{r.team.length > 1 && ` +${r.team.length - 1} more`}</div>
              : <div className="app-item-line"><i className="bi bi-search" />Finding the right expert</div>)}
            {r.status === 'completed' && <div className="app-item-acts"><Link href={`/client/requests/${r.id}`} className="btn btn-warning"><i className="bi bi-pen" /> Review &amp; sign</Link></div>}
          </RequestItem>
        ))}
        {!rows.length && <li className="empty-state py-5"><i className="bi bi-inbox" />{q ? 'No requests match your search.' : 'Nothing here yet.'}<div className="mt-3"><Link href="/client/services" className="btn btn-primary"><i className="bi bi-plus-lg" /> Request a service</Link></div></li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th>Request</th><th>Plant</th><th>Requested</th><th>Urgency</th><th>Engineer</th><th>Progress</th><th /></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.id} className={`req-row urg-row-${r.urgency}`}>
            <td><RequestCell serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} href={`/client/requests/${r.id}`} title={r.title} code={`${r.code}${r.category ? ` · ${r.category.name}` : ''}`} custom={r.custom} /></td>
            <td><span className="plant-chip"><i className="bi bi-buildings" />{r.plant.name}</span><div className="client-sub mt-1"><i className="bi bi-geo-alt" />{r.plant.city}</div></td>
            <td><ReceivedCell at={r.createdAt} by={r.requestedBy} /><div className="client-sub"><i className="bi bi-calendar-event" />Wanted {fmtDate(r.preferredDate)}</div></td>
            <td><Urgency u={r.urgency} /></td>
            <td>{r.team.length ? (
              <div className="d-flex align-items-center gap-2"><span className="cr-team">{r.team.slice(0, 3).map(t => <span key={t.id} title={t.name}><Avatar name={t.name} photo={photoUrl(t)} size="sm" /></span>)}</span>
                <div className="min-w-0"><div className="client-name">{r.team[0].name}</div>{r.team.length > 1 && <div className="client-sub">+{r.team.length - 1} more</div>}</div></div>
            ) : ['cancelled', 'closed'].includes(r.status) ? <span className="text-muted small">—</span> : <span className="cr-finding"><i className="bi bi-search" />Finding the right expert</span>}</td>
            <td><div className="cr-progress"><StatusBadge status={r.status} /><MiniProgress status={r.status} /></div></td>
            <td className="text-end">{r.status === 'completed'
              ? <Link href={`/client/requests/${r.id}`} className="btn btn-sm btn-warning text-nowrap"><i className="bi bi-pen" /> Review &amp; sign</Link>
              : <Link href={`/client/requests/${r.id}`} className="btn btn-sm btn-outline-primary text-nowrap">View <i className="bi bi-arrow-right" /></Link>}</td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={7}><div className="empty-state py-5"><i className="bi bi-inbox" />{q ? 'No requests match your search.' : 'Nothing here yet.'}<div className="mt-3"><Link href="/client/services" className="btn btn-sm btn-primary"><i className="bi bi-plus-lg" /> Request a service</Link></div></div></td></tr>}
        </tbody>
      </table></div>
    </div>
  );
}
