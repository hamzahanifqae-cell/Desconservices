import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { getCatalog, getEmployees, getRequests } from '@/lib/queries';
import { OPEN, SLA_HOURS, EVENTS, code, ago, avg, certState, responseHours } from '@/lib/format';
import { Card, ClientCell, RadialGauge, SlaClock, Urgency, EmptyRow, ReceivedCell, RequestCell, RequestItem, SlaChip } from '@/components/ui';
import { VxCarousel } from '@/components/interactive';
import { DoughnutChart } from '@/components/charts';
import { AssignButton } from '@/components/forms';

export const metadata = { title: 'Admin dashboard' };

export default async function Dashboard() {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const [R, E, catalog] = await Promise.all([getRequests(), getEmployees(), getCatalog()]);
  const open = R.filter(r => OPEN.includes(r.status));
  const unassigned = R.filter(r => ['new', 'review'].includes(r.status)).sort((a, b) => SLA_HOURS[a.urgency] - SLA_HOURS[b.urgency]);
  const urgentQueue = unassigned.filter(r => r.urgency !== 'Normal');
  const normalWaiting = unassigned.length - urgentQueue.length;
  const emergencies = open.filter(r => r.urgency === 'Emergency');
  const resp = R.map(responseHours).filter((x): x is number => x !== null);
  const certIssues = E.filter(e => certState(e.certs).cls !== 'good').length;
  const recent = await db.select().from(s.events).orderBy(desc(s.events.at)).limit(7);
  const WF = [
    { label: 'Available', n: E.filter(e => e.status === 'available').length, color: 'var(--teal-fill)' },
    { label: 'On a job', n: E.filter(e => e.status === 'on_job').length, color: 'var(--warning-fill)' },
    { label: 'On leave', n: E.filter(e => e.status === 'leave').length, color: 'var(--danger-fill)' },
  ];
  const withSla = R.filter(r => r.assignedAt);
  const met = withSla.filter(r => (responseHours(r) ?? 0) <= SLA_HOURS[r.urgency]).length;
  const metPct = withSla.length ? Math.round((met / withSla.length) * 100) : 0;
  const rated = R.filter(r => r.rating);
  const cats = catalog.map(c => ({ id: c.id, name: c.name }));
  const assign = (r: (typeof R)[number], label: React.ReactNode, cls: string) => (
    <AssignButton declined={r.declinedBy} className={cls} label={label} requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} current={r.team.map(t => t.id)} employees={E} categories={cats} />
  );
  return (
    <div className="dash">
      <div className="row g-3 mb-3">
        <div className="col-xl-7 dash-now"><VxCarousel slides={[
          { title: 'Requests overview', sub: `${open.length} open requests across ${new Set(open.map(r => r.client.id)).size} clients`, icon: 'bi-inbox-fill', tag: 'Live · requests', link: { href: '/admin/requests?tab=new', label: 'Open inbox' },
            stats: [{ value: open.length, label: 'Open', icon: 'bi-inbox' }, { value: unassigned.length, label: 'To assign', icon: 'bi-hourglass-split' }, { value: emergencies.length, label: 'Emergency', icon: 'bi-exclamation-octagon' }, { value: unassigned.filter(r => r.custom).length, label: 'Custom', icon: 'bi-chat-square-text' }] },
          { title: 'Workforce today', sub: `${E.length} engineers and technicians on the books`, icon: 'bi-people-fill', tag: 'Live · workforce', link: { href: '/admin/workforce', label: 'View workforce' },
            stats: [{ value: WF[0].n, label: 'Available', icon: 'bi-person-check' }, { value: WF[1].n, label: 'On a job', icon: 'bi-person-gear' }, { value: WF[2].n, label: 'On leave', icon: 'bi-person-dash' }, { value: certIssues, label: 'Cert alerts', icon: 'bi-patch-exclamation' }] },
          { title: 'Service quality', sub: 'How fast we respond and how clients rate the work', icon: 'bi-stars', tag: 'Live · quality', link: { href: '/admin/reports', label: 'Open reports' },
            stats: [{ value: resp.length ? `${avg(resp).toFixed(1)}h` : '—', label: 'Avg. assign time', icon: 'bi-stopwatch' }, { value: `${metPct}%`, label: 'Target met', icon: 'bi-bullseye' }, { value: rated.length, label: 'Rated jobs', icon: 'bi-chat-heart' }, { value: rated.length ? avg(rated.map(r => r.rating!)).toFixed(1) : '—', label: 'Avg. rating', icon: 'bi-star' }] },
        ]} /></div>
        <div className="col-xl-5"><div className="card h-100">
          <div className="card-header d-flex justify-content-between align-items-start"><div>Response target<div className="vx-card-sub">Requests assigned within their time limit</div></div><Link href="/admin/reports" className="small fw-medium">Reports <i className="bi bi-arrow-right" /></Link></div>
          <div className="card-body pt-2 d-flex align-items-center gap-3 flex-wrap">
            <div className="vx-tracker flex-grow-1">
              <div className="vx-total"><b>{R.length}</b><span>Total requests</span></div>
              <ul>
                <li><span className="vx-ic" style={{ ['--c' as string]: 'var(--primary)' }}><i className="bi bi-ticket-detailed" /></span><div><b>Waiting now</b><small>{unassigned.length}</small></div></li>
                <li><span className="vx-ic" style={{ ['--c' as string]: 'var(--info)' }}><i className="bi bi-check2-circle" /></span><div><b>Assigned in time</b><small>{met} of {withSla.length}</small></div></li>
                <li><span className="vx-ic" style={{ ['--c' as string]: 'var(--warning)' }}><i className="bi bi-clock" /></span><div><b>Avg. response</b><small>{resp.length ? `${avg(resp).toFixed(1)} h` : '—'}</small></div></li>
              </ul>
            </div>
            <RadialGauge value={metPct} label="Target met" />
          </div>
        </div></div>
      </div>
      <div className="row g-3">
        <div className="col-12 dash-do"><div className="card h-100 d-flex flex-column">
          <div className="card-header d-flex justify-content-between align-items-center"><span>Needs your action <span className="badge bg-danger-subtle text-danger ms-1">{urgentQueue.length}</span></span><Link href="/admin/requests?tab=new" className="small fw-medium">Open inbox <i className="bi bi-arrow-right" /></Link></div>
          <ul className="app-items d-lg-none">
            {urgentQueue.map(r => (
              <RequestItem key={r.id} href={`/admin/requests/${r.id}`} title={r.title} sub={`${r.code} · ${r.client.name} · ${r.plant.city}`} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency={r.urgency} tags={<SlaChip {...r} />}>
                <div className="app-item-acts">{assign(r, <><i className="bi bi-person-plus" /> Assign</>, 'btn btn-primary')}</div>
              </RequestItem>
            ))}
            {!urgentQueue.length && <li className="empty-state"><i className="bi bi-check2-circle" />{normalWaiting ? 'No emergency or urgent requests waiting.' : 'All caught up — every request has an engineer.'}</li>}
          </ul>
          <div className="table-responsive flex-grow-1 d-none d-lg-block"><table className="table table-clean mb-0 align-middle"><thead><tr><th>Request</th><th>Client</th><th>Received</th><th>Urgency</th><th>Response clock</th><th /></tr></thead><tbody>
            {urgentQueue.map(r => (
              <tr key={r.id} className={`req-row urg-row-${r.urgency}`}>
                <td><RequestCell serviceId={r.serviceId} categoryId={r.category?.id} href={`/admin/requests/${r.id}`} title={r.title} code={r.code} icon={r.category?.icon} color={r.category?.color} custom={r.custom} /></td>
                <td><ClientCell name={r.client.name} sub={r.plant.city} /></td>
                <td><ReceivedCell at={r.createdAt} by={r.requestedBy} /></td>
                <td><Urgency u={r.urgency} /></td><td><SlaClock {...r} /></td>
                <td className="text-end">{assign(r, <><i className="bi bi-person-plus" />Assign</>, 'btn btn-sm btn-primary')}</td></tr>
            ))}
            {!urgentQueue.length && <EmptyRow cols={6} icon="bi-check2-circle" text={normalWaiting ? 'No emergency or urgent requests waiting.' : 'All caught up — every request has an engineer.'} />}
          </tbody></table></div>
          <div className="card-footer-link"><Link href="/admin/requests">View all requests <i className="bi bi-arrow-right" /></Link><span className="text-muted small">Emergency &amp; urgent only{normalWaiting ? <> · <Link href="/admin/requests?tab=new">{normalWaiting} normal {normalWaiting === 1 ? 'request' : 'requests'} in the inbox</Link></> : null}</span></div>
        </div></div>
        <div className="col-xl-4"><div className="card h-100 workforce-card">
          <div className="card-header d-flex justify-content-between align-items-center"><span>Workforce status</span><Link href="/admin/workforce" className="small fw-medium">Manage <i className="bi bi-arrow-right" /></Link></div>
          <div className="card-body">
            <div className="wf-wrap">
              <div className="wf-donut">
                <DoughnutChart labels={WF.map(w => w.label)} data={WF.map(w => w.n)} colors={WF.map(w => w.color)} legend="none" height={150} />
                <div className="wf-center"><b>{E.length}</b><span>people</span></div>
              </div>
              <ul className="wf-legend">
                {WF.map(w => (
                  <li key={w.label}>
                    <div className="d-flex justify-content-between align-items-center"><span><i className="wf-dot" style={{ background: w.color }} />{w.label}</span><span><b>{w.n}</b> <small>{E.length ? Math.round(w.n / E.length * 100) : 0}%</small></span></div>
                    <div className="wf-bar"><div style={{ width: `${E.length ? w.n / E.length * 100 : 0}%`, background: w.color }} /></div>
                  </li>
                ))}
              </ul>
            </div>
            {certIssues > 0 && <Link href="/admin/workforce" className="wf-alert"><i className="bi bi-patch-exclamation-fill" /><span><b>{certIssues} employees</b> have certificates expired or expiring within 30 days</span><i className="bi bi-chevron-right ms-auto" /></Link>}
          </div>
        </div></div>
        <div className="col-xl-8"><Card className="h-100" title="Recent activity">
          <ul className="tl tl-cols">{recent.map(h => <li key={h.id}><Link href={`/admin/requests/${h.requestId}`} className="text-dark"><b>{code(h.requestId)}</b></Link> {(EVENTS[h.status] ?? h.status).toLowerCase()} · {h.by}<div className="text-muted small">{ago(h.at)}</div></li>)}</ul>
        </Card></div>
      </div>
    </div>
  );
}
