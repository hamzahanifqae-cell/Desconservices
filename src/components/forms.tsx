'use client';
/* Client components that need local state: chat box, smart-assign dialog, service browser, workforce table. */
import { GivenPasswordInput } from './fields';
import { useCallback, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { assignRequest, cancelRequest, deleteEmployee, removeEmployeePhoto, resetEmployeePassword, setEmployeePhoto, type Result } from '@/actions/portal';
import { certState, EMP_STATUS, fmtDate, keepEmployee, matchScore, daysUntil, photoUrl, type Role } from '@/lib/format';
import { Avatar, Breakdown, Chip, FoundIn, Hit, Price, Stars, RatingText, Req, Tick } from './ui';
import { ActionButton, Modal, ModalForm, useToast } from './interactive';
import { PhotoEditor } from './photo';
import { RequestFields, ScopeFacts } from './request-fields';
import type { FormService } from '@/lib/queries';
import { CategoryLogo, ServiceLogo, useLogosReady } from './service-logos';
import { Select } from './select';

const CANCEL_REASONS = [
  'Issue resolved / no longer needed',
  'Requested the wrong service',
  'Booked by mistake',
  'Preferred date no longer works',
  'Found another solution',
] as const;

/** Client cancel flow: pick a reason (or Other) before the confirm button appears. */
export function CancelRequestButton({ requestId, code, className = 'btn btn-outline-danger w-100' }: {
  requestId: number; code: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const close = useCallback(() => { setOpen(false); setReason(''); setOther(''); }, []);
  const canConfirm = reason === 'Other' ? other.trim().length > 0 : reason.length > 0;
  const confirm = () => {
    const text = reason === 'Other' ? other.trim() : reason;
    start(async () => {
      const fd = new FormData();
      fd.set('reason', text);
      const r = await cancelRequest('client', requestId, fd);
      if (r?.error) { toast(r.error, true); return; }
      close();
      if (r?.message) toast(r.message);
      router.refresh();
    });
  };
  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={() => setOpen(true)}>
        {pending ? <span className="spinner-border spinner-border-sm" /> : 'Cancel request'}
      </button>
      {open && (
        <Modal
          title={<span className="d-inline-flex align-items-center gap-2"><span className="confirm-ic danger"><i className="bi bi-exclamation-triangle-fill" /></span>Cancel request</span>}
          onClose={close}
          size="modal-confirm"
        >
          <div className="modal-body">
            <p className="mb-3">Cancel <b>{code}</b>? This cannot be undone.</p>
            <div className="fw-semibold mb-2">Why are you cancelling?<Req /></div>
            <div className="d-flex flex-column gap-2">
              {CANCEL_REASONS.map(opt => (
                <label key={opt} className="form-check check-row border rounded p-2 mb-0">
                  <Tick type="radio" name="cancel-reason" value={opt} checked={reason === opt} onChange={() => setReason(opt)} />
                  <span className="form-check-label">{opt}</span>
                </label>
              ))}
              <label className="form-check check-row border rounded p-2 mb-0">
                <Tick type="radio" name="cancel-reason" value="Other" checked={reason === 'Other'} onChange={() => setReason('Other')} />
                <span className="form-check-label">Other</span>
              </label>
              {reason === 'Other' && (
                <textarea
                  className="form-control"
                  rows={3}
                  maxLength={500}
                  placeholder="Tell us why you are cancelling… *"
                  value={other}
                  onChange={e => setOther(e.target.value)}
                  autoFocus
                />
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-light" onClick={close}>No, go back</button>
            {canConfirm && (
              <button type="button" className="btn btn-danger px-4" disabled={pending} onClick={confirm}>
                {pending ? <span className="spinner-border spinner-border-sm" /> : 'Yes, continue'}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

type Emp = { id: string; name: string; email?: string; photo: string | null; trade: string; city: string; status: string; rating: number; jobs: number; skills: string[]; certs: { name: string; expiresAt: Date }[]; emergencies: number[]; openJobs: number[] };

const NO_DECLINES: string[] = [];

export function AssignButton({ requestId, title, catId, city, people, current, employees, categories, label, className, declined = NO_DECLINES, hold, urgency }: {
  requestId: number; title: string; urgency: string; catId: string | null; city: string; people: number; current: string[];
  employees: Emp[]; categories: { id: string; name: string }[]; label: React.ReactNode; className?: string; declined?: string[]; hold: 'quote' | 'answer' | null;
}) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(catId ?? categories[0]?.id ?? '');
  const [sel, setSel] = useState<string[]>(current);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const [q, setQ] = useState('');
  const ranked = useMemo(() => employees.map(e => {
    const m = matchScore(e, cat, city);
    // nobody gets a second emergency job
    if (urgency === 'Emergency' && e.emergencies.some(x => x !== requestId)) return { e, score: Math.max(0, m.score - 30), why: [['bad', 'On an emergency job'] as [string, string], ...m.why.filter(w => w[1] !== 'On a job')], blocked: true, sos: true };
    // someone who already declined this job drops down the list and is clearly flagged
    return declined.includes(e.name) ? { e, ...m, score: Math.max(0, m.score - 30), why: [['bad', 'Declined this job'] as [string, string], ...m.why] } : { e, ...m };
  }).sort((a, b) => b.score - a.score), [employees, cat, city, declined, urgency, requestId]);
  // the best matches and everyone already picked; a search looks through all engineers
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = words.length ? ranked.filter(({ e }) => words.every(w => e.name.toLowerCase().includes(w))) : ranked.filter(({ e }, i) => i < Math.max(10, people + 5) || sel.includes(e.id));
  const free = ranked.filter(x => !x.blocked).length;
  const busy = employees.filter(e => e.status === 'on_job' && sel.includes(e.id) && !current.includes(e.id)).map(e => e.name);
  const toggle = (id: string) => setSel(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));
  // no accepted quotation yet: the button leads to it instead
  if (hold) return <Link href={`/admin/requests/${requestId}#quotation`} className={(className ?? 'btn btn-primary').replace('btn-primary', 'btn-outline-primary')} title="People can be assigned once the client accepts the quotation">{hold === 'quote' ? 'Send quotation' : 'Waiting for client'}</Link>;
  return (
    <>
      <button type="button" className={className ?? 'btn btn-primary'} onClick={() => { setSel(current); setErr(''); setQ(''); setOpen(true); }}>{label}</button>
      {open && (
        <Modal title={`Assign: ${title}`} onClose={() => setOpen(false)} size="modal-lg">
          <div className="modal-body">
            <div className="assign-facts"><span><i className="bi bi-geo-alt" />{city}</span><span><i className="bi bi-people" />{people} {people > 1 ? 'people' : 'person'} asked for</span></div>
            <div className="d-flex align-items-center gap-2 mb-3"><label className="small fw-semibold text-nowrap">Match by trade</label>
              <Select size="sm" style={{ maxWidth: 300 }} ariaLabel="Match by trade" value={cat} onChange={setCat} options={categories.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
            <div className="wf-search assign-search mb-3"><i className="bi bi-search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search engineers by name" aria-label="Search engineers by name" autoComplete="off" />
              {q && <button type="button" aria-label="Clear search" onClick={() => setQ('')}><i className="bi bi-x-lg" /></button>}</div>
            <div className="small text-muted mb-2" role="status">{words.length ? `${list.length} of ${employees.length} engineers match “${q.trim()}”` : <><i className="bi bi-stars text-orange" /> Best matches first, ranked by skill, city, availability, rating and valid certificates.</>}</div>
            {err && <div className="alert alert-danger py-2 small">{err}</div>}
            {!free && <div className="alert alert-warning py-2 small">No engineer is available now. Add engineers in Workforce, or wait until someone is free.</div>}
            {list.map(({ e, score, why, blocked, ...x }) => {
              const on = sel.includes(e.id);
              const tone = score >= 80 ? 'high' : score >= 60 ? 'mid' : 'low';
              return (
                <label key={e.id} className={`match ${blocked ? 'off' : ''} ${on ? 'on' : ''}`} title={'sos' in x ? 'Already has an emergency job' : blocked ? 'Not available: on leave or certificate expired' : undefined}>
                  <input type="checkbox" className="match-input" checked={on} disabled={blocked && !on} onChange={() => toggle(e.id)} />
                  <span className="match-tick" aria-hidden="true"><i className="bi bi-check-lg" /></span>
                  <span className="match-avatar"><Avatar name={e.name} photo={photoUrl(e)} /></span>
                  <div className="match-info">
                    <div className="match-name"><Hit text={e.name} q={words} />{on && <span className="match-selected"><i className="bi bi-check2" />Selected</span>}{blocked && <span className="match-blocked">Unavailable</span>}</div>
                    <div className="match-sub">{e.trade} <span className="sep">•</span> <i className="bi bi-geo-alt" />{e.city} <span className="sep">•</span> <RatingText rating={e.rating} jobs={e.jobs} /> <span className="sep">•</span> {e.jobs} jobs</div>
                    <div className="match-chips">{why.map(([c, t]) => <Chip key={t} cls={c}>{t}</Chip>)}</div>
                  </div>
                  <div className={`match-score ${tone}`}>
                    <div className="match-pct">{score}<small>%</small></div>
                    <div className="match-label">match</div>
                    <div className="match-bar"><div style={{ width: `${score}%` }} /></div>
                  </div>
                </label>
              );
            })}
            {!list.length && <div className="empty-state"><i className="bi bi-search" />{words.length ? 'No engineer has this name.' : 'No engineers yet.'}</div>}
          </div>
          {busy.length > 0 && <div className="assign-busy"><i className="bi bi-hourglass-split" />{busy.join(' and ')} {busy.length > 1 ? 'are' : 'is'} on a job. This job will wait in the queue and start when they finish.</div>}
          <div className="modal-footer assign-foot"><div className="assign-picked">
              {sel.length ? <span className="match-stack">{sel.slice(0, 5).map(id => { const em = employees.find(x => x.id === id); return em ? <span key={id} title={em.name}><Avatar name={em.name} photo={photoUrl(em)} size="sm" /></span> : null; })}{sel.length > 5 && <span className="assign-more">+{sel.length - 5}</span>}</span> : null}
              <span className="small text-muted">{sel.length ? <><b className="text-dark">{sel.length}</b> selected</> : 'Select at least one person'}</span></div>
            <button type="button" className="btn btn-light" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-primary" disabled={pending || !sel.length} onClick={() => start(async () => {
              const r: Result = await assignRequest(requestId, sel);
              if (r.error) setErr(r.error); else { setOpen(false); toast(r.message ?? 'Assigned'); }
            })}>{pending ? <span className="spinner-border spinner-border-sm" /> : 'Assign & notify'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

type Cat = { id: string; name: string; description: string; color: string; services: FormService[] };
export function ServiceBrowser({ catalog, plants, createAction, initialCat = 'all' }: { catalog: Cat[]; plants: { id: string; name: string }[]; createAction: (fd: FormData) => Promise<Result>; initialCat?: string }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(catalog.some(c => c.id === initialCat) ? initialCat : 'all');
  useLogosReady(catalog.flatMap(c => c.services.map(s => ({ serviceId: s.id, categoryId: c.id }))));
  const needle = q.trim().toLowerCase();
  const groups = catalog
    .filter(c => cat === 'all' || c.id === cat)
    .map(c => ({
      c,
      services: c.services.filter(s => !needle || `${s.name} ${/breakdown/i.test(s.name) ? 'equipment shutdown' : ''} ${s.description} ${s.includes.join(' ')} ${c.name}`.toLowerCase().includes(needle)),
    }))
    .filter(g => g.services.length > 0);
  const total = catalog.reduce((a, c) => a + c.services.length, 0);
  return (
    <>
      <div className="svc-intro d-flex justify-content-between flex-wrap gap-3 mb-3">
        <div><h4 className="fw-bold mb-0">What does your plant need?</h4><div className="text-muted">{total} services in {catalog.length} categories</div></div>
        <div className="input-group" style={{ maxWidth: 340 }}><span className="input-group-text bg-white"><i className="bi bi-search" /></span><input className="form-control" placeholder="Search e.g. motor, welding, PLC" value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>
      <div className="cat-pills mb-3">
        <button className={`btn btn-sm ${cat === 'all' ? 'btn-dark' : 'btn-outline-secondary'}`} onClick={() => setCat('all')}>All</button>
        {catalog.map(c => (
          <button key={c.id} aria-pressed={cat === c.id} className={`btn btn-sm ${cat === c.id ? 'btn-dark' : 'btn-outline-secondary'}`} onClick={() => setCat(c.id)}>
            <CategoryLogo categoryId={c.id} color={c.color} size={22} /> {c.name}
          </button>
        ))}
      </div>
      {groups.map(({ c, services }) => (
        <section key={c.id} className="svc-group mb-4">
          <div className="svc-group-head">
            <ServiceLogo categoryId={c.id} color={c.color} size={52} variant="image" eager={cat !== 'all'} />
            <div>
              <h5 className="fw-bold mb-0"><Hit text={c.name} q={q} /></h5>
              <div className="small text-muted">{c.description ? `${c.description} · ` : ''}{services.length} service{services.length === 1 ? '' : 's'}</div>
            </div>
          </div>
          <div className="row g-3">
            {services.map(s => (
              <div className="col-6 col-lg-4 col-xxl-3" key={s.id}>
                <div className="svc-card">
                  <h6><Breakdown text={s.name} q={q} /></h6>
                  <p className="svc-text"><Hit text={s.description} q={q} /></p>
                  {s.includes.map(l => <FoundIn key={l} icon="bi-check2" label="Included" text={l} q={q} />)}
                  <div className="svc-mid"><div><Price value={s.price} discount={s.discount} /><ScopeFacts s={s} /></div><ServiceLogo serviceId={s.id} categoryId={c.id} color={c.color} size={96} className="svc-pic" eager={cat !== 'all'} /></div>
                  <ModalForm trigger="Request Service" triggerClass="btn btn-primary" title="Request a service" action={createAction} submitLabel="Submit request" redirectTo="/client/requests/:id">
                    <RequestFields plants={plants} service={s} />
                  </ModalForm>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      {!groups.length && (
        <div className="empty-state mb-4"><i className="bi bi-search" />No services match your search.</div>
      )}
      <div className="row g-3">
        <div className="col-12 col-lg-4 col-xxl-3"><div className="svc-card custom">
          <h6>Can&apos;t find what you need?</h6>
          <p className="svc-text">Describe the job in your own words. Our team will review it and assign the right expert.</p>
          <div className="svc-mid"><div /><ServiceLogo color="var(--ff-primary)" size={96} className="svc-pic" variant="image" /></div>
          <ModalForm trigger="Describe a custom need" triggerClass="btn btn-primary" title="Describe a custom need" action={createAction} submitLabel="Submit request" redirectTo="/client/requests/:id">
            <RequestFields plants={plants} custom categories={catalog.map(c => ({ id: c.id, name: c.name }))} />
          </ModalForm>
        </div></div>
      </div>
    </>
  );
}

/** `icon`: the small one in the table. The click must not open the row's pop-up as well. */
const DeleteEmployee = ({ e, icon }: { e: Emp; icon?: boolean }) => (
  <span onClick={x => x.stopPropagation()}>
    <ActionButton className={icon ? 'btn btn-sm btn-light svc-del' : 'btn btn-sm btn-outline-danger'} title={`Delete ${e.name}`} blocked={keepEmployee(e.name, e.openJobs)} action={deleteEmployee.bind(null, e.id)}
      confirmText={`Delete ${e.name}? They can no longer sign in, and their details and certificates are removed. Their name stays on any jobs they did. This cannot be undone.`}>
      <i className="bi bi-trash" />{icon ? <span className="visually-hidden">Delete {e.name}</span> : ' Delete employee'}
    </ActionButton>
  </span>
);

export function WorkforceTable({ employees, categories, actions }: { employees: Emp[]; categories: { id: string; name: string }[]; actions?: React.ReactNode }) {
  const [q, setQ] = useState(''); const [trade, setTrade] = useState(''); const [city, setCity] = useState(''); const [status, setStatus] = useState('');
  const [viewId, setViewId] = useState('');
  const view = employees.find(e => e.id === viewId); // read from the live list, so a new photo shows at once
  const router = useRouter();
  const trades = [...new Set(employees.map(e => e.trade))].sort(), cities = [...new Set(employees.map(e => e.city))].sort();
  const rows = employees.filter(e => (!q || `${e.name} ${e.trade} ${e.city}`.toLowerCase().includes(q.trim().toLowerCase())) && (!trade || e.trade === trade) && (!city || e.city === city) && (!status || e.status === status));
  const catName = (id: string) => categories.find(c => c.id === id)?.name ?? id;
  return (
    <>
      <div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">
          {[['', 'All'], ...Object.entries(EMP_STATUS).map(([k, [l]]) => [k, l])].map(([k, l]) => (
            <li className="nav-item" key={k}><button type="button" className={`nav-link py-1 ${status === k ? 'active' : 'text-dark'}`} onClick={() => setStatus(k)}>
              {k && <span className={`wf-dot wf-dot-${k}`} />}{l} <span className="badge bg-light text-dark">{k ? employees.filter(e => e.status === k).length : employees.length}</span>
            </button></li>
          ))}
        </ul>
        <div className="d-flex gap-2 ms-auto flex-wrap align-items-center">
          <div className="wf-search"><i className="bi bi-search" /><input placeholder="Search name, trade, city" value={q} onChange={e => setQ(e.target.value)} /></div>
          <Select size="sm" style={{ width: 170 }} ariaLabel="Trade" value={trade} onChange={setTrade} options={[{ value: '', label: 'All trades', icon: 'bi-grid' }, ...trades.map(t => ({ value: t, label: t }))]} />
          <Select size="sm" style={{ width: 140 }} ariaLabel="City" value={city} onChange={setCity} options={[{ value: '', label: 'All cities', icon: 'bi-globe2' }, ...cities.map(t => ({ value: t, label: t, icon: 'bi-geo-alt' }))]} />
          {actions}
        </div>
      </div>
      <ul className="app-items d-lg-none">
        {rows.map(e => { const c = certState(e.certs), [sl, sc] = EMP_STATUS[e.status] ?? ['—', '']; return (
          <li key={e.id} className="app-item">
            <span className="wf-av"><Avatar name={e.name} photo={photoUrl(e)} /><i className={`wf-dot wf-dot-${e.status}`} /></span>
            <div className="app-item-main">
              <button type="button" className="app-item-title" onClick={() => setViewId(e.id)}><Hit text={e.name} q={q} /></button>
              <div className="app-item-sub"><Hit text={e.trade} q={q} /> · <Hit text={e.city} q={q} /></div>
              <div className="app-item-tags"><Chip cls={sc}>{sl}</Chip>{c.cls !== 'good' && <Chip cls={c.cls} icon="bi-exclamation-triangle">{c.text}</Chip>}{e.jobs > 0 && <span className="app-item-note"><i className="bi bi-briefcase" /> {e.jobs} {e.jobs === 1 ? 'job' : 'jobs'} done</span>}</div>
            </div>
            <i className="bi bi-chevron-right app-item-go" />
          </li>); })}
        {!rows.length && <li className="empty-state"><i className="bi bi-search" />{employees.length ? 'No employees match these filters.' : 'No engineers yet. Tap Add employee to create the first one.'}</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th>Employee</th><th>Trade &amp; skills</th><th>City</th><th>Status</th><th>Jobs done</th><th>Certificates</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>{rows.map(e => { const c = certState(e.certs), [sl, sc] = EMP_STATUS[e.status] ?? ['—', ''];
          const next = [...e.certs].sort((a, b) => +new Date(a.expiresAt) - +new Date(b.expiresAt))[0];
          return (
          <tr key={e.id} className={`row-link req-row wf-row-${e.status}`} onClick={() => setViewId(e.id)}>
            <td><div className="d-flex align-items-center gap-2"><span className="wf-av"><Avatar name={e.name} photo={photoUrl(e)} size="sm" /><i className={`wf-dot wf-dot-${e.status}`} /></span><div><div className="client-name"><Hit text={e.name} q={q} /></div><div className="client-sub">{e.id.toUpperCase()}</div></div></div></td>
            <td><div className="d-flex align-items-center gap-2">{e.skills[0] && <ServiceLogo categoryId={e.skills[0]} size={34} color="var(--primary)" variant="image" className="req-logo" />}<div className="min-w-0"><div className="client-name"><Hit text={e.trade} q={q} /></div><div className="client-sub">{e.skills.map(catName).join(' · ')}</div></div></div></td>
            <td><span className="client-sub"><i className="bi bi-geo-alt" /><Hit text={e.city} q={q} /></span></td>
            <td><Chip cls={sc} icon={e.status === 'available' ? 'bi-check-circle' : e.status === 'on_job' ? 'bi-tools' : 'bi-moon'}>{sl}</Chip></td>
            <td><span className="cl-count"><b>{e.jobs}</b></span></td>
            <td><Chip cls={c.cls} icon={c.cls === 'good' ? 'bi-patch-check' : 'bi-exclamation-triangle'}>{c.text}</Chip>{next && <div className="client-sub mt-1">{next.name} · {fmtDate(next.expiresAt)}</div>}</td>
            <td className="text-end"><div className="d-flex justify-content-end gap-2 wf-acts"><span className="btn btn-sm btn-outline-primary text-nowrap">View <i className="bi bi-arrow-right" /></span><DeleteEmployee e={e} icon /></div></td>
          </tr>); })}
          {!rows.length && <tr><td colSpan={7}><div className="empty-state">{employees.length ? <><i className="bi bi-search" />No employees match these filters.</> : <><i className="bi bi-people" />No engineers yet. Click <b className="mx-1">Add employee</b> to create the first one.</>}</div></td></tr>}</tbody>
      </table></div>
      {view && (
        <Modal title={view.name} onClose={() => setViewId('')}>
          <div className="modal-body">
            <div className="d-flex gap-3 align-items-center mb-3"><PhotoEditor name={view.name} photo={photoUrl(view)} save={setEmployeePhoto.bind(null, view.id)} remove={removeEmployeePhoto.bind(null, view.id)} /><div><h5 className="fw-bold mb-0">{view.name}</h5><div className="text-muted">{view.trade} · {view.city}</div><Chip cls={EMP_STATUS[view.status]?.[1]}>{EMP_STATUS[view.status]?.[0]}</Chip> <span className="small text-muted">{view.jobs} {view.jobs === 1 ? 'job' : 'jobs'} done</span></div></div>
            <div className="mb-3"><div className="small text-muted mb-1">Skills</div>{view.skills.map(s => <Chip key={s}>{catName(s)}</Chip>)}{!view.skills.length && <span className="text-muted">None yet. Add them in Service catalog, on a category.</span>}</div>
            <div><div className="small text-muted mb-1">Certificates</div>{view.certs.map(c => { const d = daysUntil(c.expiresAt); return (
              <div key={c.name} className="d-flex justify-content-between border rounded p-2 mb-1 small"><span><i className="bi bi-patch-check" /> {c.name}</span><Chip cls={d < 0 ? 'bad' : d <= 30 ? 'warn' : 'good'}>{d < 0 ? `Expired ${fmtDate(c.expiresAt)}` : `Valid to ${fmtDate(c.expiresAt)}`}</Chip></div>); })}</div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <button className="btn btn-sm btn-outline-primary" onClick={() => { setViewId(''); router.push(`/admin/requests?emp=${encodeURIComponent(view.id)}`); }}>View this person&apos;s jobs</button>
              <ModalForm trigger={<><i className="bi bi-key" /> Reset password</>} triggerClass="btn btn-sm btn-outline-secondary" title={`New password for ${view.name}`} action={resetEmployeePassword.bind(null, view.id)} submitLabel="Set password">
                <p className="small text-muted mb-3">They sign in with <b>{view.email}</b>. Setting a new password signs them out on all devices.</p>
                <div className="mb-3"><label className="form-label">New password<Req /></label><GivenPasswordInput hidden name="password" /></div>
                <div><label className="form-label">Confirm password<Req /></label><GivenPasswordInput hidden name="passwordConfirm" placeholder="Type it again" /></div>
              </ModalForm>
              <DeleteEmployee e={view} />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

