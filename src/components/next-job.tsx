'use client';
/* The pop-up an engineer sees when the next job leaves the queue: go on, or ask the office for leave first. */
import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { askLeave } from '@/actions/portal';
import { Modal, useToast } from './interactive';
import { ServiceLogo } from './service-logos';

export const LeaveReason = () => (
  <>
    <label className="form-label fw-semibold" htmlFor="leave-reason">Why do you need leave?<span className="text-danger"> *</span></label>
    <textarea className="form-control" id="leave-reason" name="reason" rows={3} minLength={3} maxLength={300} required autoFocus placeholder="e.g. I am not feeling well" />
    <p className="small text-muted mt-2 mb-0">The office gets an email. If they agree, you are on leave and they give this job to someone else.</p>
  </>
);

type Job = { id: number; code: string; title: string; client: string; place: string; date: string; urgency: string; serviceId: string | null; catId?: string; color?: string };

export function NextJobPopup({ job }: { job: Job }) {
  const key = `ff-next-job-${job.id}`; // shown once for each job; the job page keeps both choices
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  useEffect(() => { let seen = null; try { seen = localStorage.getItem(key); } catch { /* storage is off */ } if (!seen) setOpen(true); }, [key]);
  const close = useCallback(() => { try { localStorage.setItem(key, '1'); } catch { /* storage is off */ } setOpen(false); }, [key]);
  if (!open) return null;
  return (
    <Modal title={asking ? 'Ask for leave' : 'Your next job is ready'} onClose={close}>
      <form onSubmit={ev => { ev.preventDefault(); const fd = new FormData(ev.currentTarget); setErr(''); start(async () => { const r = await askLeave(job.id, fd); if (r.error) setErr(r.error); else { close(); toast(r.message ?? 'Sent'); } }); }}>
        <div className="modal-body">
          {err && <div className="alert alert-danger py-2 small">{err}</div>}
          <div className="next-job">
            <ServiceLogo serviceId={job.serviceId} categoryId={job.catId} color={job.color ?? 'var(--primary)'} size={asking ? 44 : 72} className="req-logo" />
            <div className="min-w-0"><div className="small text-muted">{job.code}</div><div className="next-job-title">{job.title}</div>
              {!asking && <ul><li><i className="bi bi-buildings" />{job.client}</li><li><i className="bi bi-geo-alt" />{job.place}</li><li><i className="bi bi-calendar-event" />{job.date}</li></ul>}
              {job.urgency !== 'Normal' && <span className={`next-job-urg ${job.urgency === 'Emergency' ? 'is-sos' : ''}`}>{job.urgency}</span>}</div>
          </div>
          {asking ? <div className="mt-3"><LeaveReason /></div> : <p className="small text-muted mt-3 mb-0">Not able to do it? Ask the office for leave before you start.</p>}
        </div>
        <div className="modal-footer">
          {asking ? <>
            <button type="button" className="btn btn-light" onClick={() => { setAsking(false); setErr(''); }}>Back</button>
            <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? <span className="spinner-border spinner-border-sm" /> : 'Send request'}</button>
          </> : <>
            <button key="ask" type="button" className="btn btn-outline-secondary" onClick={() => setAsking(true)}><i className="bi bi-moon" /> Ask for leave</button>
            <Link href={`/employee/jobs/${job.id}`} className="btn btn-primary" onClick={close}><i className="bi bi-arrow-right-circle" /> Go to next job</Link>
          </>}
        </div>
      </form>
    </Modal>
  );
}
