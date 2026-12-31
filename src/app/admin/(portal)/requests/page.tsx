import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { getCatalog, getEmployees, getRequests } from '@/lib/queries';
import { assignHold, ACTIVE_WORK, OPEN, ago, contractEnd, contractPeriod, fmtDate, isAmc, clientPhoto, photoUrl } from '@/lib/format';
import { Avatar, ClientCell, EmptyRow, FoundIn, Hit, HitCode, leadOf, ReceivedCell, RequestCell, RequestItem, SlaChip, SlaClock, Stars, StatusBadge, Urgency } from '@/components/ui';
import { findRequests } from '@/lib/search';
import { AssignButton } from '@/components/forms';
import { LiveSearch } from '@/components/interactive';

export const metadata = { title: 'Requests' };
const TABS: [string, string, (r: Awaited<ReturnType<typeof getRequests>>[number]) => boolean][] = [
  ['all', 'All', () => true], ['new', 'Unassigned', r => ['new', 'review'].includes(r.status)], ['custom', 'Custom', r => r.custom && r.status !== 'cancelled'],
  ['contract', 'Contracts', r => isAmc(r) && r.status !== 'cancelled'],
  ['emergency', 'Emergency', r => r.urgency === 'Emergency' && OPEN.includes(r.status)], ['progress', 'In progress', r => ACTIVE_WORK.includes(r.status)],
  ['done', 'Completed', r => ['completed', 'closed'].includes(r.status)], ['cancelled', 'Cancelled', r => r.status === 'cancelled'],
];

/** The client's stars and comment, for the Completed list. The full review is on the request's own page. */
function Review({ r }: { r: Awaited<ReturnType<typeof getRequests>>[number] }) {
  if (!r.rating) return <span className="small text-muted">{r.status === 'completed' ? 'Waiting for client' : 'No review'}</span>;
  return <div className="rv-cell"><div className="cl-rating"><Stars value={r.rating} /><span>{r.rating}/5</span></div>{r.ratingComment && <div className="rv-text" title={r.ratingComment}>“{r.ratingComment}”</div>}</div>;
}

/** When a yearly contract would end, counted from the start date the client asked for. */
function ContractEnds({ r }: { r: Awaited<ReturnType<typeof getRequests>>[number] }) {
  if (!r.contractMonths) return <span className="small text-muted">Not given</span>;
  return <><div className="received-date text-nowrap">{fmtDate(contractEnd(r.preferredDate, r.contractMonths))}</div><div className="client-sub">{contractPeriod(r.contractMonths)} from {fmtDate(r.preferredDate)}</div></>;
}

export default async function Requests({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; emp?: string; client?: string }> }) {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const { tab = 'all', q = '', emp, client } = await searchParams;
  const [R, E, catalog] = await Promise.all([getRequests(), getEmployees(), getCatalog()]);
  const f = TABS.find(t => t[0] === tab) ?? TABS[0];
  const done = f[0] === 'done'; // nothing to assign here, so the last column shows the review
  const contracts = f[0] === 'contract';
  const clock = contracts ? 'rq-clock-wide' : done ? 'd-none d-xxl-table-cell' : undefined; // makes room for the extra column on small laptops
  // opened from an engineer's or a client's card: match the person by id, never by name, so a similar word elsewhere cannot slip in
  const person = emp ? E.find(e => e.id === emp) : undefined;
  const company = client ? R.find(r => r.clientId === client)?.client.name ?? 'this client' : undefined;
  const scope = R.filter(r => (!emp || r.team.some(t => t.id === emp)) && (!client || r.clientId === client));
  const keep = { ...(emp && { emp }), ...(client && { client }) };
  // the search runs first, so the tab numbers count only what it found
  const found = findRequests('admin', scope, q);
  const rows = found.filter(f[2]);
  const none = scope.length ? 'No requests match.' : emp ? `${person?.name ?? 'This engineer'} has no jobs yet.` : client ? 'This client has no requests yet.' : 'No requests match.';
  const cats = catalog.map(c => ({ id: c.id, name: c.name }));
  return (
    <div className="card">
      <div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">{TABS.map(([id, l, fn]) => (
          <li className="nav-item" key={id}><Link className={`nav-link py-1 ${id === 'emergency' ? 'tab-red' : ''} ${tab === id ? 'active' : 'text-dark'}`} href={`/admin/requests?${new URLSearchParams({ tab: id, ...(q && { q }), ...keep })}`}>{l} <span className="badge bg-light text-dark">{found.filter(fn).length}</span></Link></li>
        ))}</ul>
        <LiveSearch className="ms-auto" action="/admin/requests" q={q}><input type="hidden" name="tab" value={tab} />{Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<input className="form-control form-control-sm" style={{ maxWidth: 260 }} name="q" defaultValue={q} placeholder="Search ID, client, city, employee" autoComplete="off" /></LiveSearch>
      </div>
      {(emp || client) && <div className="req-scope">{person && <Avatar name={person.name} photo={photoUrl(person)} />}{!person && <i className="bi bi-buildings req-scope-ic" />}
        <span className="req-scope-who">{emp ? 'Jobs assigned to' : 'Requests from'} <b>{emp ? person?.name ?? 'this engineer' : company}</b></span><Link href="/admin/requests" className="btn btn-sm btn-outline-primary"><i className="bi bi-list-ul" />Show all requests</Link></div>}
      <ul className="app-items d-lg-none">
        {rows.map(r => (
          <RequestItem key={r.id} href={`/admin/requests/${r.id}`} title={<Hit text={r.title} q={q} />} sub={<><HitCode id={r.id} q={q} />{' · '}<Hit text={r.client.name} q={q} />{' · '}<Hit text={`${r.plant.name}, ${r.plant.city}`} q={q} /></>} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency={r.urgency} tags={OPEN.includes(r.status) && !r.assignedAt ? <SlaChip {...r} /> : null}>
            {r.team.length > 0 && <div className="app-item-line"><span className="cr-team">{r.team.slice(0, 3).map(t => <Avatar key={t.id} name={t.name} photo={photoUrl(t)} size="sm" />)}</span><span><Hit text={leadOf(r.team, q).name} q={q} />{r.team.length > 1 && ` +${r.team.length - 1} more`}</span></div>}
            {done && <div className="app-item-line"><Review r={r} /></div>}
            {contracts && <div className="app-item-line"><i className="bi bi-calendar-range" /><span>{r.contractMonths ? <>Ends <b>{fmtDate(contractEnd(r.preferredDate, r.contractMonths))}</b> · {contractPeriod(r.contractMonths)}</> : 'Contract end not given'}</span></div>}
            {['new', 'review'].includes(r.status) && <div className="app-item-acts"><AssignButton urgency={r.urgency} declined={r.declinedBy} className="btn btn-primary" label="Assign" requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} hold={assignHold(r)} current={r.team.map(t => t.id)} employees={E} categories={cats} /></div>}
          </RequestItem>
        ))}
        {!rows.length && <li className="empty-state"><i className="bi bi-inbox" />{none}</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th className="rq-id">ID</th><th>Request</th><th>Client / plant</th><th>Received</th>{contracts && <th>Contract ends</th>}<th>Urgency</th><th className={clock}>Response clock</th><th>Assigned</th><th>Status</th>{done ? <th>Client review</th> : <th><span className="visually-hidden">Actions</span></th>}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={`req-row urg-row-${r.urgency}`}>
              <td className="rq-id fw-semibold"><Link href={`/admin/requests/${r.id}`}><HitCode id={r.id} q={q} /></Link></td>
              <td><RequestCell serviceId={r.serviceId} categoryId={r.category?.id} href={`/admin/requests/${r.id}`} title={<Hit text={r.title} q={q} />} code={<><span className="rq-code"><HitCode id={r.id} q={q} /> · </span>{r.category?.name ?? 'Custom'}</>} icon={r.category?.icon} color={r.category?.color} custom={r.custom} /></td>
              <td><ClientCell name={r.client.name} photo={clientPhoto(r.client)} sub={`${r.plant.name}, ${r.plant.city}`} icon="bi-buildings" q={q} /></td>
              <td><ReceivedCell at={r.createdAt} by={r.requestedBy} /></td>
              {contracts && <td><ContractEnds r={r} /></td>}
              <td><Urgency u={r.urgency} /></td><td className={clock}><SlaClock {...r} /></td>
              <td>{r.team.length ? <span className="rq-team d-inline-flex align-items-center gap-1" title={r.team.map(t => t.name).join(', ')}>{r.team.slice(0, 3).map(t => <Avatar key={t.id} name={t.name} photo={photoUrl(t)} size="sm" />)}{r.team.length > 3 && <span className="small text-muted">+{r.team.length - 3}</span>}</span> : <span className="text-muted small">—</span>}{r.team.length > 0 && <FoundIn icon="bi-person" text={leadOf(r.team, q).name} q={q} />}</td>
              <td><StatusBadge status={r.status} /></td>
              {done ? <td><Review r={r} /></td> : <td className="text-end">{['new', 'review'].includes(r.status) && <AssignButton urgency={r.urgency} declined={r.declinedBy} className="btn btn-sm btn-primary" label="Assign" requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} hold={assignHold(r)} current={r.team.map(t => t.id)} employees={E} categories={cats} />}</td>}
            </tr>
          ))}
          {!rows.length && <EmptyRow cols={contracts ? 10 : 9} text={none} />}
        </tbody>
      </table></div>
    </div>
  );
}
