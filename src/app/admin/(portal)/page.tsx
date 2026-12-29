import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { desc, eq, inArray, isNotNull, sum } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { getActivity, getCatalog, getEmployees, getRequests } from '@/lib/queries';
import { agreedTotal, assignHold, clientPhoto, rupees, OPEN, SLA_HOURS, byUrgency, EVENTS, code, ago, avg, certState, responseHours } from '@/lib/format';
import { Card, ClientCell, SlaClock, Urgency, EmptyRow, ReceivedCell, RequestCell, RequestItem, SlaChip } from '@/components/ui';
import { VxCarousel } from '@/components/interactive';
import { DoughnutChart } from '@/components/charts';
import { AssignButton } from '@/components/forms';

export const metadata = { title: 'Admin dashboard' };

// eslint-disable-next-line @next/next/no-img-element
const TodoPic = ({ name }: { name: string }) => <img src={`/logos/todo-${name}.webp`} alt="" width={128} height={128} />;

export default async function Dashboard() {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const [R, E, catalog, activity, signups, quotes, received, priced] = await Promise.all([getRequests(), getEmployees(), getCatalog(), getActivity(),
    db.select({ company: s.clientApplications.companyName }).from(s.clientApplications).where(eq(s.clientApplications.status, 'pending')),
    db.select().from(s.quotations).where(inArray(s.quotations.status, ['sent', 'accepted'])),
    db.select({ requestId: s.payments.requestId, paid: sum(s.payments.amount) }).from(s.payments).groupBy(s.payments.requestId),
    db.select({ id: s.requests.id, price: s.requests.price, discount: s.requests.priceDiscount }).from(s.requests).where(isNotNull(s.requests.price))]);
  const open = R.filter(r => OPEN.includes(r.status));
  const unassigned = R.filter(r => ['new', 'review'].includes(r.status)).sort(byUrgency);
  const urgentQueue = unassigned.filter(r => r.urgency !== 'Normal');
  const normalWaiting = unassigned.length - urgentQueue.length;
  const from = new Set(open.map(r => r.client.id)).size;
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
    <AssignButton urgency={r.urgency} declined={r.declinedBy} className={cls} label={label} requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people} hold={assignHold(r)} current={r.team.map(t => t.id)} employees={E} categories={cats} />
  );
  // what waits for the office. One item opens itself, several open their list
  const inbox = '/admin/requests?tab=new', names = (l: string[]) => [...new Set(l)].slice(0, 2).join(', ') + (new Set(l).size > 2 ? ' and others' : '');
  const toQuote = unassigned.filter(r => assignHold(r) === 'quote'), toAssign = unassigned.filter(r => !assignHold(r)), asked = unassigned.filter(r => assignHold(r) === 'answer').length;
  const left = activity.filter(a => !a.submittedAt);
  const paid = new Map(received.map(p => [p.requestId, Number(p.paid)]));
  // a set price is due once somebody is assigned, a quotation as soon as it is accepted
  const owed = R.filter(r => r.status !== 'cancelled' && (r.proposal?.status === 'accepted' || !['new', 'review'].includes(r.status))).map(r => ({
    id: r.id, due: (agreedTotal(priced.find(x => x.id === r.id) ?? { price: null, discount: null }, quotes.filter(q => q.requestId === r.id)) ?? 0) - (paid.get(r.id) ?? 0),
  })).filter(x => x.due > 0).sort((a, b) => a.id - b.id);
  const single = (l: { id: number }[], many: string, at = '') => (l.length === 1 ? `/admin/requests/${l[0].id}${at}` : many);
  // in order of importance: the first one with something waiting becomes the big tile
  const todo = [
    { label: 'Assign engineers', short: 'To assign', hint: toAssign.length ? 'Need engineers' : 'All have one', n: toAssign.length, sub: names(toAssign.map(r => r.client.name)), none: 'Every ready job has an engineer', href: single(toAssign, inbox), pic: 'assign', color: '#ef4444' },
    { label: 'Send a quotation', short: 'Quotations', hint: toQuote.length ? 'Need a price' : asked ? `${asked} with the client` : 'None to send', n: toQuote.length, sub: names(toQuote.map(r => r.client.name)), none: asked ? `${asked} waiting for the client’s answer` : 'No quotation to send', href: single(toQuote, inbox), pic: 'quote', color: '#3b82f6' },
    { label: 'Answer signup requests', short: 'Signups', hint: signups.length ? 'Want to join' : 'None new', n: signups.length, sub: names(signups.map(a => a.company)), none: 'No new signup requests', href: '/admin/clients?tab=applications', pic: 'signup', color: '#6366f1' },
    { label: 'Collect payments', short: 'Payments', hint: owed.length ? `${rupees(owed.reduce((n, q) => n + q.due, 0))} due` : 'All collected', n: owed.length, sub: `${rupees(owed.reduce((n, q) => n + q.due, 0))} left to pay`, none: 'Nothing left to collect', href: owed.length ? `/admin/requests/${owed[0].id}#payments` : '/admin/clients?tab=top', pic: 'pay', color: '#10b981' },
    { label: 'Follow up unfinished requests', short: 'Unfinished', hint: left.length ? 'Not sent yet' : 'All sent', n: left.length, sub: names(left.map(a => a.client)), none: 'No unfinished requests', href: '/admin/clients?tab=activity', pic: 'follow', color: '#f59e0b' },
  ];
  const first = todo.find(x => x.n), rest = todo.filter(x => x !== first);
  const waiting = todo.reduce((n, x) => n + x.n, 0);
  return (
    <div className="dash">
      <div className="row g-3 mb-3">
        <div className="col-xl-7 dash-now"><VxCarousel slides={[
          { title: 'Requests overview', sub: `${open.length} open ${open.length === 1 ? 'request' : 'requests'} from ${from} ${from === 1 ? 'client' : 'clients'}`, icon: 'bi-inbox-fill', tag: 'Live · requests', link: { href: '/admin/requests?tab=new', label: 'Open inbox' },
            stats: [{ value: open.length, label: 'Open', icon: 'bi-inbox' }, { value: unassigned.length, label: 'To assign', icon: 'bi-hourglass-split' }, { value: emergencies.length, label: 'Emergency', icon: 'bi-exclamation-octagon' }, { value: unassigned.filter(r => r.custom).length, label: 'Custom', icon: 'bi-chat-square-text' }] },
          { title: 'Workforce today', sub: `${E.length} engineers and technicians on the books`, icon: 'bi-people-fill', tag: 'Live · workforce', link: { href: '/admin/workforce', label: 'View workforce' },
            stats: [{ value: WF[0].n, label: 'Available', icon: 'bi-person-check' }, { value: WF[1].n, label: 'On a job', icon: 'bi-person-gear' }, { value: WF[2].n, label: 'On leave', icon: 'bi-person-dash' }, { value: certIssues, label: 'Cert alerts', icon: 'bi-patch-exclamation' }] },
          { title: 'Service quality', sub: 'How fast we respond and how clients rate the work', icon: 'bi-stars', tag: 'Live · quality', link: { href: '/admin/reports', label: 'Open reports' },
            stats: [{ value: resp.length ? `${avg(resp).toFixed(1)}h` : '—', label: 'Avg. assign time', icon: 'bi-stopwatch' }, { value: `${metPct}%`, label: 'Target met', icon: 'bi-bullseye' }, { value: rated.length, label: 'Rated jobs', icon: 'bi-chat-heart' }, { value: rated.length ? avg(rated.map(r => r.rating!)).toFixed(1) : '—', label: 'Avg. rating', icon: 'bi-star' }] },
        ]} /></div>
        <div className="col-xl-5 dash-now"><div className="card h-100 d-flex flex-column">
          <div className="card-header"><div>To-do list<div className="vx-card-sub">{waiting ? `${waiting} ${waiting === 1 ? 'thing needs' : 'things need'} you` : 'Nothing is waiting for you'}</div></div></div>
          <div className="todo">
            {first ? (
              <Link href={first.href} className="todo-first" style={{ ['--c' as string]: first.color }}>
                <span className="todo-text"><small className="todo-tag">Start here</small><b>{first.label}</b><small>{first.sub}</small><span className="todo-go">{first.n} waiting <i className="bi bi-arrow-right" /></span></span><TodoPic name={first.pic} />
              </Link>
            ) : <div className="todo-first" style={{ ['--c' as string]: '#10b981' }}><span className="todo-text"><b>All caught up</b><small>Nothing is waiting for you. Well done!</small></span><TodoPic name="done" /></div>}
            <ul>{rest.map(x => (
              <li key={x.label}><Link href={x.href} className={`todo-tile ${x.n ? '' : 'none'}`} style={{ ['--c' as string]: x.color }} title={`${x.label}: ${x.n ? x.sub : x.none}`}>
                <span className="todo-text"><b>{x.n || <i className="bi bi-check2" aria-label="Nothing" />}</b><strong>{x.short}</strong><small>{x.hint}</small></span><TodoPic name={x.pic} />
              </Link></li>
            ))}</ul>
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
          <div className="table-responsive flex-grow-1 d-none d-lg-block"><table className="table table-clean mb-0 align-middle"><thead><tr><th>Request</th><th>Client</th><th>Received</th><th>Urgency</th><th>Response clock</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
            {urgentQueue.map(r => (
              <tr key={r.id} className={`req-row urg-row-${r.urgency}`}>
                <td><RequestCell serviceId={r.serviceId} categoryId={r.category?.id} href={`/admin/requests/${r.id}`} title={r.title} code={r.code} icon={r.category?.icon} color={r.category?.color} custom={r.custom} /></td>
                <td><ClientCell name={r.client.name} photo={clientPhoto(r.client)} sub={r.plant.city} /></td>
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
