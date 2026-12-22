/* Full job page shared by the admin and client portals. */
import { Fragment } from 'react';
import Link from 'next/link';
import { saveService } from '@/actions/catalog';
import { adminSetStatus, cancelRequest, rateRequest } from '@/actions/portal';
import { STATUS, OPEN, ago, fmtDate, fmtDT, certState, halfHours, photoUrl, workTime, type Viewer } from '@/lib/format';
import type { RequestDetail } from '@/lib/queries';
import { Avatar, Card, Chip, JobHero, SlaChip, Stars, StatusBadge, Stepper, Urgency, RatingText, Opt, Req } from './ui';
import { ActionButton, ModalForm } from './interactive';
import { ServiceScope } from './request-fields';
import { Chat } from './chat';
import { AssignButton, CancelRequestButton } from './forms';
import { Select } from './select';

type Emp = Parameters<typeof AssignButton>[0]['employees'][number];

export function FileChips({ files }: { files: RequestDetail['files'] }) {
  if (!files.length) return null;
  return <div>{files.map(f => f.storedName
    ? <a key={f.id} className="chip file-chip" href={`/api/files/${f.id}`} target="_blank" rel="noreferrer"><i className={`bi ${f.mime.startsWith('image/') ? 'bi-image' : 'bi-paperclip'}`} />{f.filename}</a>
    : <span key={f.id} className="chip" title="Sample file name from the demo data"><i className="bi bi-paperclip" />{f.filename}</span>)}</div>;
}

/** `staff`: also shows the office the hours the app counted, marked when the engineer's number is more than half an hour off. */
export function ReportCard({ r, staff }: { r: RequestDetail; staff?: boolean }) {
  if (!r.report) return null;
  const done = workTime(r.history), counted = staff && done ? halfHours(done) : null;
  const photos = r.files.filter(f => f.kind === 'report');
  return (
    <Card className="mb-3 o-report" title={<span><i className="bi bi-file-earmark-check text-success" /> Job report</span>}>
      <p className="fs-6">{r.report.work}</p>
      <div className="row small g-2 mb-2">
        <div className="col-sm-4"><span className="text-muted">Hours worked</span><br /><b>{r.report.hours}</b>
          {counted !== null && <div className={Math.abs(r.report.hours - counted) > 0.5 ? 'text-danger fw-semibold' : 'text-muted'}>Counted by the app: {counted}</div>}</div>
        <div className="col-sm-4"><span className="text-muted">Parts used</span><br /><b>{r.report.parts || '—'}</b></div>
        <div className="col-sm-4"><span className="text-muted">Submitted</span><br /><b>{fmtDT(r.report.at)}</b></div>
      </div>
      {photos.some(p => p.storedName && p.mime.startsWith('image/')) && <div className="d-flex gap-2 flex-wrap mb-2">{photos.filter(p => p.storedName && p.mime.startsWith('image/')).map(p => (
        // eslint-disable-next-line @next/next/no-img-element
        <a key={p.id} href={`/api/files/${p.id}`} target="_blank" rel="noreferrer"><img className="report-photo" src={`/api/files/${p.id}`} alt={p.filename} /></a>))}</div>}
      {r.safetyAt && <div className="mb-2"><Chip cls="good" icon="bi-cone-striped">Safety checklist completed {fmtDT(r.safetyAt)}</Chip></div>}
      <div className="d-flex align-items-end gap-3 mt-2"><div><div className="small text-muted">Client representative</div><b>{r.report.signedBy}</b></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.report.signature ? <img src={r.report.signature} alt="signature" className="sig-img" style={{ height: 60, borderBottom: '1px solid #ccc' }} /> : <span className="small text-muted fst-italic">signed on device</span>}</div>
    </Card>
  );
}

const RATING_WORD = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** The client's stars and comment, shown once the work is done. */
export function ReviewCard({ r, role }: { r: RequestDetail; role: Viewer['role'] }) {
  if (!['completed', 'closed'].includes(r.status)) return null;
  const closed = r.history.filter(h => h.status === 'closed').at(-1);
  return (
    <Card className="mb-3 o-review" title={<span><i className="bi bi-star-fill review-ico" /> {role === 'client' ? 'Your review' : 'Client review'}</span>}>
      {r.rating ? <>
        <div className="review-score"><b>{r.rating}<small>/5</small></b><div><Stars value={r.rating} /><div className="small text-muted">{RATING_WORD[r.rating]}</div></div></div>
        {r.ratingComment ? <blockquote className="review-text">{r.ratingComment}</blockquote> : <p className="small text-muted mb-0">No comment was written.</p>}
        <div className="small text-muted mt-2">{closed ? <><b>{closed.by}</b>, {r.client.name} · {fmtDT(closed.at)}</> : r.client.name}</div>
      </> : <div className="small text-muted">{r.status === 'closed' ? 'This job was closed without a review.' : role === 'client' ? 'Confirm the job to leave your rating and comment.' : 'Waiting for the client to confirm the job and leave a review.'}</div>}
    </Card>
  );
}

export function Messages({ r, viewer }: { r: RequestDetail; viewer: Viewer }) {
  const messages = r.messages.map(m => {
    const mine = m.role === viewer.role && (m.role !== 'employee' || m.fromName === viewer.name);
    const engineer = m.role === 'employee' ? r.teamFull.find(e => e.name === m.fromName) : undefined;
    return { id: m.id, name: m.fromName, role: m.role, photo: engineer ? photoUrl(engineer) : null, text: m.text, at: m.at, mine,
      unread: !mine && !m.reads.some(x => x.reader === viewer.key), reads: mine ? m.reads.map(({ name, at }) => ({ name, at })) : [] };
  });
  return (
    <div id="messages" className="o-chat">
      <Card title="Messages"><Chat role={viewer.role} requestId={r.id} messages={messages} closed={['closed', 'cancelled'].includes(r.status)} /></Card>
    </div>
  );
}

export function TeamCard({ r }: { r: RequestDetail }) {
  return (
    <Card className="mb-3 o-team" title="Assigned team">
      {r.teamFull.length ? r.teamFull.map(e => { const c = certState(e.certs); return (
        <div key={e.id} className="d-flex gap-2 align-items-center mb-3"><Avatar name={e.name} photo={photoUrl(e)} />
          <div className="flex-grow-1 lh-sm"><div className="fw-semibold text-dark">{e.name}</div><div className="small text-muted">{e.trade} · {e.experience} yrs</div><div className="small"><RatingText rating={e.rating} jobs={e.jobs} /> <span className="text-muted">· {e.jobs} jobs</span></div></div>
          <div className="text-end"><Chip cls={c.cls} icon="bi-patch-check">{c.cls === 'good' ? 'Certified' : c.text}</Chip>
            <div className="small text-muted mt-1">{e.accepted ? (r.status === 'on_way' ? <span className="text-info"><i className="bi bi-truck" /> On the way</span> : 'Confirmed') : 'Awaiting reply'}</div></div>
        </div>); }) : <div className="text-muted small">Not assigned yet.</div>}
    </Card>
  );
}

export function ActivityLog({ r }: { r: RequestDetail }) {
  return (
    <Card className="o-log" title="Activity log">
      <ul className="tl">{r.history.map(h => <li key={h.id}><b>{STATUS[h.status] ?? h.status}</b> · {h.by}{h.note && <div className="text-muted">{h.note}</div>}<div className="text-muted small">{fmtDT(h.at)}</div></li>)}</ul>
    </Card>
  );
}

export function RequestDetailView({ r, viewer, employees, categories }: {
  r: RequestDetail; viewer: Viewer; employees?: Emp[]; categories: { id: string; name: string }[];
}) {
  const { role } = viewer;
  const actions: React.ReactNode[] = [];
  if (role === 'client') {
    if (r.status === 'completed') actions.push(
      <ModalForm key="rate" trigger={<><i className="bi bi-check2-circle" /> Confirm job done & rate</>} triggerClass="btn btn-success w-100 mb-2" title="Confirm & rate the work" action={rateRequest} submitLabel="Confirm & close job" submitClass="btn-success">
        <input type="hidden" name="id" value={r.id} />
        <p className="text-center">Was <b>{r.title}</b> completed to your satisfaction?</p>
        <div className="form-label text-center mb-0">Your rating<Req /></div>
        <div className="star-input mb-3">{[5, 4, 3, 2, 1].map(n => <Fragment key={n}><input type="radio" name="rating" id={`st${n}`} value={n} defaultChecked={n === 5} /><label htmlFor={`st${n}`}>★</label></Fragment>)}</div>
        <label className="form-label" htmlFor="rate-comment">Comments for the team<Opt /></label>
        <textarea className="form-control" id="rate-comment" name="comment" rows={2} placeholder="e.g. Quick and tidy work" />
      </ModalForm>);
    if (['new', 'review'].includes(r.status)) actions.push(<CancelRequestButton key="cancel" requestId={r.id} code={r.code} />);
  } else {
    if (r.custom && r.status === 'new') actions.push(<ActionButton key="rev" className="btn btn-outline-secondary w-100 mb-2" action={adminSetStatus.bind(null, r.id, 'review')}><i className="bi bi-eye" /> Mark as under review</ActionButton>);
    if (['new', 'review', 'assigned'].includes(r.status) && employees) actions.push(
      <AssignButton declined={r.declinedBy} key="assign" className="btn btn-primary w-100 mb-2" label={r.team.length ? 'Reassign' : 'Assign employee'} requestId={r.id} title={r.title} catId={r.category?.id ?? null} city={r.plant.city} people={r.people}
        current={r.team.map(t => t.id)} employees={employees} categories={categories} />);
    if (r.custom && ['new', 'review'].includes(r.status)) actions.push(
      <ModalForm key="conv" trigger={<><i className="bi bi-plus-square" /> Add as a catalog service</>} triggerClass="btn btn-outline-primary w-100 mb-2" title="Add as a catalog service" action={saveService.bind(null, null)} submitLabel="Add service">
        <p className="small text-muted">Turn this custom request into a standard service, so other clients can request it directly.</p>
        <div className="mb-3"><label className="form-label">Category<Req /></label><Select name="cat" defaultValue={r.category?.id ?? categories[0]?.id} options={categories.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
        <div className="mb-3"><label className="form-label">Service name<Req /></label><input className="form-control" name="name" defaultValue={r.title} required /></div>
        <div><label className="form-label">Short description<Req /></label><textarea className="form-control" name="desc" rows={2} defaultValue={r.description.slice(0, 300)} maxLength={300} required /></div>
      </ModalForm>);
    if (r.status === 'on_hold') actions.push(<ActionButton key="res" className="btn btn-outline-primary w-100 mb-2" action={adminSetStatus.bind(null, r.id, 'resume')}>Resume job</ActionButton>);
    if (r.status === 'completed') actions.push(<ActionButton key="close" className="btn btn-outline-success w-100 mb-2" action={adminSetStatus.bind(null, r.id, 'close')}>Close on client&apos;s behalf</ActionButton>);
    if (OPEN.includes(r.status)) actions.push(<ActionButton key="cancel" className="btn btn-outline-danger w-100" confirmText={`Cancel request ${r.code}? This cannot be undone.`} action={cancelRequest.bind(null, 'admin', r.id)}>Cancel request</ActionButton>);
  }
  const base = role === 'admin' ? '/admin/requests' : '/client/requests';
  return (
    <>
      <JobHero serviceId={r.serviceId} categoryId={r.category?.id} code={r.code} title={<>{r.title} {r.custom && <Chip cls="warn">Custom request</Chip>}</>} icon={r.category?.icon} color={r.category?.color}
        meta={[['bi-buildings', r.client.name], ['bi-geo-alt', `${r.plant.name}, ${r.plant.city}`], ['bi-calendar-event', `Preferred ${fmtDate(r.preferredDate)}`], ['bi-clock-history', `Created ${ago(r.createdAt)}`]]}
        badges={<><StatusBadge status={r.status} /><Urgency u={r.urgency} />{role === 'admin' && <SlaChip {...r} />}</>}
        back={{ href: base, label: 'All requests' }} />
      <div className="row g-3 job-cols">
        <div className="col-xl-8">
          <div className="card mb-3 o-steps"><div className="card-body"><Stepper status={r.status} /></div></div>
          <Card className="mb-3 o-details" title="Request details">
            {/* every row uses the same three columns, so the fields line up */}
            <div className="row g-3 small rd-grid">
              <div className="col-sm-4"><span className="text-muted">Client</span><br /><b>{r.client.name}</b><br />{r.clientFull.contactName} · <a href={`tel:${r.clientFull.phone}`}>{r.clientFull.phone}</a></div>
              <div className="col-sm-4"><span className="text-muted">Plant</span><br /><b>{r.plant.name}</b><br />{r.plant.address}</div>
              <div className="col-sm-4"><span className="text-muted">Trade</span><br /><b>{r.category?.name ?? 'Not set'}</b></div>
              <div className="col-sm-4"><span className="text-muted">Preferred date</span><br /><b>{fmtDate(r.preferredDate)}</b></div>
              <div className="col-sm-4"><span className="text-muted">People needed</span><br /><b>{r.people}</b></div>
              <div className="col-sm-4"><span className="text-muted">Received</span><br /><b>{fmtDate(r.createdAt)}</b><br />{ago(r.createdAt)}</div>
              <div className="col-12"><span className="text-muted">Description</span><p className="mb-0 fs-6">{r.description}</p></div>
              {r.scope && <div className="col-12 svc-scope-cell"><ServiceScope s={r.scope} staff={role === 'admin'} /></div>}
              <div className="col-12"><FileChips files={r.files.filter(f => f.kind === 'request')} /></div>
            </div>
          </Card>
          <ReportCard r={r} staff={role === 'admin'} />
          <ReviewCard r={r} role={role} />
          <Messages r={r} viewer={viewer} />
        </div>
        <div className="col-xl-4">
          {actions.length > 0 && <Card className={`mb-3 ${role === 'client' ? (r.status === 'completed' ? 'app-actions' : 'o-last') : 'o-actions'}`} title="Actions">{actions}</Card>}
          <TeamCard r={r} />
          <ActivityLog r={r} />
        </div>
      </div>
    </>
  );
}
