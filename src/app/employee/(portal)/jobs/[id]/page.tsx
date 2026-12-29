import { nameError } from '@/lib/validate';
import { FilesInput, NameInput } from '@/components/fields';
import { code, validId, viewerOf } from '@/lib/format';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { askLeave, completeSafety, holdJob, resumeJob, submitReport, withdrawLeave } from '@/actions/portal';
import { requireEmployee } from '@/lib/auth';
import { cameFromQueue, getLeave, getRequestDetail } from '@/lib/queries';
import { ago, fmtDate, fmtDT, isAmc } from '@/lib/format';
import { Card, Chip, JobHero, StatusBadge, Stepper, Urgency, Opt, Req } from '@/components/ui';
import { ActionButton, ModalForm, SignaturePad } from '@/components/interactive';
import { ServiceScope } from '@/components/request-fields';
import { ContractPeriod, FileChips, Messages, ReportCard, ReviewCard, TeamCard } from '@/components/request-detail';
import { myJobs } from '@/components/employee';
import { LeaveReason } from '@/components/next-job';
import { ReasonPicker } from '@/components/select';

const SAFETY = ['I am wearing full PPE (helmet, shoes, gloves, glasses)', 'Permit to work is signed by the plant', 'Machine is isolated and locked out (LOTO)', 'Work area is clear and safe'];

async function safetyAction(id: number, fd: FormData) {
  'use server';
  return completeSafety(id, fd.getAll('check').length);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = validId((await params).id);
  return { title: id ? code(id) : 'Not found' };
}

export default async function Job({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await requireEmployee();
  const r = await getRequestDetail(Number(id));
  const me = r?.team.find(t => t.id === e.id);
  if (!r || !me) notFound();
  const leave = r.status === 'accepted' ? await getLeave(r.id) : [], myLeave = leave.find(l => l.employeeId === e.id)?.state;
  const canAsk = r.status === 'accepted' && !myLeave && await cameFromQueue(r.id);
  let next: React.ReactNode = null;
  if (r.status === 'assigned') {
    const { current } = await myJobs(e.id);
    const others = r.teamFull.filter(t => t.id !== e.id && t.status !== 'available').map(t => t.name);
    next = <div className="alert alert-info small mb-0"><i className="bi bi-hourglass-split me-1" /><b>This job is in your queue.</b> {current
      ? <>You can start it after you complete <Link href={`/employee/jobs/${current.id}`} className="fw-semibold text-decoration-underline">{current.code}</Link>{others.length ? `, once ${others.join(', ')} can join too` : ''}.</>
      : others.length ? `You can start it when ${others.join(', ')} can join.` : e.status === 'leave' ? 'You can start it when you are available again.' : 'It will be ready in a moment.'}</div>;
  }
  else if (r.status === 'review') next = <div className="alert alert-info small mb-0"><i className="bi bi-people me-1" />The office is completing the team. You will be told when it is ready.</div>;
  else if (leave.some(l => l.state === 'asked')) next = <><div className="alert alert-info small mb-2"><i className="bi bi-moon me-1" />{myLeave === 'asked' ? 'You asked for leave. The office will answer soon.' : `${leave.find(l => l.state === 'asked')!.name} asked for leave. You can start when the office has answered.`}</div>
    {myLeave === 'asked' && <ActionButton className="btn btn-outline-primary w-100" action={withdrawLeave.bind(null, r.id)}>I can do this job after all</ActionButton>}</>;
  else if (['accepted', 'on_way'].includes(r.status)) next = <>
    {myLeave === 'refused' && <div className="alert alert-warning small"><i className="bi bi-info-circle me-1" />The office could not approve your leave. Please go on with this job.</div>}
    <ModalForm trigger={<><i className="bi bi-play-fill" /> Start work</>} triggerClass="btn btn-primary w-100" title="Safety checklist" action={safetyAction.bind(null, r.id)} submitLabel="Start work" hideCancel>
      <p className="small text-muted">Tick every item before starting work.<Req /></p>
      {SAFETY.map((t, i) => <div className="form-check check-row border rounded p-3 mb-2" key={t}><input className="form-check-input" type="checkbox" name="check" value={i} required id={`sf${i}`} /><label className="form-check-label" htmlFor={`sf${i}`}>{t}</label></div>)}
    </ModalForm><div className="small text-muted mt-2">Press this at the plant. You will complete the safety checklist first.</div>
    {canAsk && <ModalForm trigger={<><i className="bi bi-moon" /> Ask for leave</>} triggerClass="btn btn-outline-secondary w-100 mt-3" title="Ask for leave" action={askLeave.bind(null, r.id)} submitLabel="Send request"><LeaveReason /></ModalForm>}</>;
  else if (r.status === 'in_progress') next = <>
    <ModalForm trigger={<><i className="bi bi-clipboard-check" /> Complete job</>} triggerClass="btn btn-success w-100 mb-2" title="Job report" action={submitReport} submitLabel="Submit report" submitClass="btn-success">
      <input type="hidden" name="id" value={r.id} />
      <div className="mb-3"><label className="form-label fw-semibold">What did you do?<Req /></label><textarea className="form-control" name="work" rows={3} required placeholder="e.g. Installed panel, terminated 24 cables, megger test OK" /></div>
      <div className="row g-2 mb-3"><div className="col-5"><label className="form-label fw-semibold">Hours<Req /></label><input type="number" className="form-control" name="hours" min={0.5} max={999} step={0.5} placeholder="e.g. 4" required /></div>
        <div className="col-7"><label className="form-label fw-semibold">Parts used<Opt /></label><input className="form-control" name="parts" placeholder="e.g. 2 bearings" /></div></div>
      <div className="mb-3"><label className="form-label fw-semibold">Before / after photos<Opt /></label><FilesInput name="photos" accept="image/*" /></div>
      <div className="mb-2"><label className="form-label fw-semibold">Client representative<Req /></label><NameInput name="signedBy" defaultValue={nameError(r.clientFull.contactName) ? '' : r.clientFull.contactName} required /></div>
      <label className="form-label fw-semibold">Client signature<Req /></label><SignaturePad />
    </ModalForm>
    <ModalForm trigger={<><i className="bi bi-pause-circle" /> Put on hold</>} triggerClass="btn btn-outline-secondary w-100" title="Put job on hold" action={holdJob} submitLabel="Put on hold" submitClass="btn-warning">
      <input type="hidden" name="id" value={r.id} /><label className="form-label">Reason<Req /></label>
      <ReasonPicker reasons={['Waiting for spare parts', 'Waiting for client to stop the machine', 'Need extra team members', 'Waiting for permit']} />
    </ModalForm></>;
  else if (r.status === 'on_hold') next = <ActionButton className="btn btn-primary w-100" action={resumeJob.bind(null, r.id)}><i className="bi bi-play-fill" /> Resume work</ActionButton>;
  else if (r.status === 'completed') next = <div className="alert alert-success small mb-0">Report sent. Waiting for the client to confirm.</div>;
  else if (r.status === 'closed') next = <div className="alert alert-secondary small mb-0">Job closed{r.rating ? '. The client’s review is on this page' : ''}.</div>;
  else next = <div className="text-muted small">No action needed.</div>;

  return (
    <>
      <JobHero serviceId={r.serviceId} categoryId={r.category?.id} code={r.code} title={r.title} icon={r.category?.icon} color={r.category?.color}
        meta={[['bi-buildings', r.client.name], ['bi-geo-alt', `${r.plant.name}, ${r.plant.city}`], ['bi-calendar-event', fmtDate(r.preferredDate)], ['bi-clock-history', `Assigned ${ago(r.assignedAt ?? r.createdAt)}`]]}
        badges={<><StatusBadge status={r.status} /><Urgency u={r.urgency} /></>} back={{ href: '/employee', label: 'My jobs' }} />
      <div className="row g-3 job-cols">
        <div className="col-xl-8">
          <div className="card mb-3 o-steps"><div className="card-body"><Stepper r={r} /></div></div>
          <Card className="mb-3 o-details" title="What to do">
            <p className="fs-6">{r.description}</p>
            <ServiceScope s={r.scope} staff />
            <div className="row g-3 small"><div className="col-sm-4"><span className="text-muted">Trade</span><br /><b>{r.category?.name ?? 'Not set'}</b></div><div className="col-sm-4"><span className="text-muted">{isAmc(r) ? 'Start date' : 'Date'}</span><br /><b>{fmtDate(r.preferredDate)}</b></div><ContractPeriod r={r} /><div className="col-sm-4"><span className="text-muted">Team size</span><br /><b>{r.team.length}</b></div>{r.scope?.duration && <div className="col-sm-4"><span className="text-muted">Usual duration</span><br /><b>{r.scope.duration}</b></div>}</div>
            <div className="mt-3"><FileChips files={r.files.filter(f => f.kind === 'request')} /></div>
            {r.safetyAt && <div className="mt-2"><Chip cls="good" icon="bi-cone-striped">Safety checklist done {fmtDT(r.safetyAt)}</Chip></div>}
          </Card>
          <ReportCard r={r} />
          <ReviewCard r={r} role="employee" />
          <Messages r={r} viewer={viewerOf('employee', e)} />
        </div>
        <div className="col-xl-4">
          <Card className={`mb-3 ${['completed', 'closed', 'cancelled'].includes(r.status) ? 'o-actions' : 'app-actions'}`} title="Next step">{next}</Card>
          <Card className="mb-3 o-site" title="Site and contact"><div className="small">
            <div className="mb-2"><i className="bi bi-buildings text-muted" /> <b>{r.client.name}</b></div>
            <div className="mb-2"><i className="bi bi-geo-alt text-muted" /> {r.plant.name}<br /><span className="ms-3 text-muted">{r.plant.address}</span></div>
            <div><i className="bi bi-person text-muted" /> {[r.clientFull.contactName, r.clientFull.contactRole].filter(Boolean).join(', ')} · <span className="text-nowrap">{r.clientFull.phone || 'No phone number yet'}</span></div>
          </div>
            <div className="d-flex gap-2 mt-3">
              {r.clientFull.phone && <a className="btn btn-outline-primary flex-fill" href={`tel:${r.clientFull.phone}`}><i className="bi bi-telephone" /> Call</a>}
              <a className="btn btn-outline-primary flex-fill" href={`https://maps.google.com/?q=${encodeURIComponent(`${r.plant.address}, ${r.plant.city}`)}`} target="_blank" rel="noopener noreferrer"><i className="bi bi-geo-alt" /> Directions</a>
            </div></Card>
          <TeamCard r={r} />
        </div>
      </div>
    </>
  );
}
