import Link from 'next/link';
import { acceptJob } from '@/actions/portal';
import { requireEmployee } from '@/lib/auth';
import { getRequests, type RequestRow } from '@/lib/queries';
import { ACTIVE_WORK, currentJob, fmtDate } from '@/lib/format';
import { Card, EmptyRow, RequestItem, StatusBadge, Urgency } from '@/components/ui';
import { ServiceLogo } from '@/components/service-logos';
import { ActionButton } from '@/components/interactive';
import { DeclineButton, myJobs } from '@/components/employee';

export const metadata = { title: 'My jobs' };

function JobTable({ rows, empty }: { rows: RequestRow[]; empty: string }) {
  return (<>
    <ul className="app-items d-lg-none">
      {rows.map(r => <RequestItem key={r.id} href={`/employee/jobs/${r.id}`} title={r.title} sub={<>{r.code} · {r.client.name}</>} serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color} status={r.status} urgency={r.urgency}>
        <div className="app-item-line"><i className="bi bi-geo-alt" />{r.plant.name}, {r.plant.city}</div><div className="app-item-line"><i className="bi bi-calendar-event" />{fmtDate(r.preferredDate)}</div>
      </RequestItem>)}
      {!rows.length && <li className="empty-state"><i className="bi bi-inbox" />{empty}</li>}
    </ul>
    <div className="table-responsive d-none d-lg-block"><table className="table mb-0 align-middle">
      <thead><tr><th>ID</th><th>Job</th><th>Client / plant</th><th>Date</th><th>Urgency</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{rows.map(r => (
        <tr key={r.id}><td className="fw-semibold">{r.code}</td><td><div className="req-cell"><ServiceLogo serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color ?? 'var(--primary)'} size={36} className="req-logo" /><div><span className="req-title">{r.title}</span><div className="req-code">{r.category?.name}</div></div></div></td>
          <td>{r.client.name}<div className="small text-muted">{r.plant.name}, {r.plant.city}</div></td><td>{fmtDate(r.preferredDate)}</td><td><Urgency u={r.urgency} /></td>
          <td><StatusBadge status={r.status} /></td><td className="text-end"><Link href={`/employee/jobs/${r.id}`} className="btn btn-sm btn-outline-primary">Open</Link></td></tr>
      ))}{!rows.length && <EmptyRow cols={7} text={empty} />}</tbody>
    </table></div>
  </>);
}

export default async function EmployeeJobs() {
  const e = await requireEmployee();
  const J = await myJobs(e.id);
  const mine = (r: RequestRow) => r.team.find(t => t.id === e.id);
  const fresh = J.filter(r => ['assigned', 'accepted'].includes(r.status) && !mine(r)?.accepted);
  const active = J.filter(r => [...ACTIVE_WORK, 'review'].includes(r.status) && !fresh.includes(r)); // review = the office is completing the team
  const busy = currentJob(J, e.id);
  const waiting = J.filter(r => r.status === 'completed');
  const current = active.find(r => ['on_way', 'in_progress'].includes(r.status)) ?? active[0];
  return (
    <>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-calendar3" />{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h3>Hello, {e.name.split(' ')[0]}</h3>
          <p>{e.trade} · {e.city} · {fresh.length ? `${fresh.length} new ${fresh.length === 1 ? 'job' : 'jobs'} waiting for you` : active.length ? `${active.length} active ${active.length === 1 ? 'job' : 'jobs'}` : 'no jobs right now'}</p>
        </div>
        {current && <div className="client-hero-actions"><Link href={`/employee/jobs/${current.id}`} className="btn btn-hero"><i className="bi bi-play-circle" /> Continue current job ({current.code})</Link></div>}
      </div>
      {fresh.length > 0 && <div className="card mb-3 vx-new-jobs"><div className="card-header text-orange"><i className="bi bi-bell-fill" /> New jobs assigned to you</div><div className="card-body">
        {busy && <div className="alert alert-info small"><i className="bi bi-info-circle me-1" />You can accept a new job after you complete <Link href={`/employee/jobs/${busy.id}`} className="fw-semibold text-decoration-underline">{busy.code}</Link>.</div>}
        {fresh.map(r => (
          <div key={r.id} className="new-job d-flex flex-wrap justify-content-between align-items-center gap-3 border rounded-3 p-3 mb-2">
            <div className="d-flex align-items-center gap-3"><ServiceLogo serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color ?? 'var(--primary)'} size={44} className="req-logo" /><div><div className="fw-bold text-dark">{r.title} <span className="text-muted small">{r.code}</span></div><div className="small text-muted">{r.client.name} · {r.plant.name}, {r.plant.city} · {fmtDate(r.preferredDate)} · <Urgency u={r.urgency} /></div></div></div>
            <div className="new-job-acts d-flex gap-2"><Link href={`/employee/jobs/${r.id}`} className="btn btn-sm btn-light">Details</Link><DeclineButton id={r.id} />{busy ? <button type="button" className="btn btn-sm btn-success" disabled title={`Complete ${busy.code} first`}><i className="bi bi-lock" /> Accept</button> : <ActionButton className="btn btn-sm btn-success" action={acceptJob.bind(null, r.id)}><i className="bi bi-check-lg" /> Accept</ActionButton>}</div>
          </div>))}
      </div></div>}
      <Card className="mb-3" body={false} title="My active jobs"><JobTable rows={active} empty="No active jobs right now." /></Card>
      {waiting.length > 0 && <Card body={false} title="Waiting for client sign-off"><JobTable rows={waiting} empty="" /></Card>}
    </>
  );
}
