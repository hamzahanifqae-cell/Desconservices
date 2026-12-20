/* The fields of the "request a service" form (no hooks, so it can render in server or client components). */
import { dateInput } from '@/lib/format';
import type { FormService } from '@/lib/queries';
import { PlantPicker, Select } from './select';
import { ServiceLogo } from './service-logos';

type Scope = { includes: string[]; prepare: string; duration: string; team: number };

export function ScopeFacts({ s }: { s: Scope }) {
  if (!s.duration && s.team < 2) return null;
  return <div className="svc-facts">{s.duration && <span><i className="bi bi-clock" />{s.duration}</span>}{s.team > 1 && <span><i className="bi bi-people" />Usually {s.team} people</span>}</div>;
}

/** What a service covers and what must be ready on site. Shows nothing for services without these details. */
export function ServiceScope({ s, staff }: { s: Scope | null; staff?: boolean }) {
  if (!s || (!s.includes.length && !s.prepare)) return null;
  return (
    <div className="svc-scope">
      {s.includes.length > 0 && <div><h6>What&apos;s included</h6><ul>{s.includes.map(l => <li key={l}><i className="bi bi-check2" />{l}</li>)}</ul></div>}
      {s.prepare && <div><h6>{staff ? 'The client should have ready' : 'Please have ready'}</h6><p>{s.prepare}</p></div>}
    </div>
  );
}

export function RequestFields({ plants, service, custom, defaultTitle, categories, urgency = 'Normal' }: {
  plants: { id: string; name: string }[];
  service?: FormService;
  custom?: boolean; defaultTitle?: string; categories?: { id: string; name: string }[]; urgency?: string;
}) {
  const tomorrow = dateInput(new Date(Date.now() + 864e5));
  return (
    <>
      <input type="hidden" name="serviceId" value={service?.id ?? ''} />
      <input type="hidden" name="custom" value={custom ? '1' : ''} />
      {service && (
        <div className="d-flex align-items-center gap-2 p-2 rounded mb-3" style={{ background: 'var(--ff-bg)' }}>
          <ServiceLogo serviceId={service.id} categoryId={service.catId} color={service.color} size={52} />
          <div className="min-w-0"><div className="fw-bold text-dark">{service.name}</div><div className="small text-muted">{service.catName}</div><ScopeFacts s={service} /></div>
        </div>
      )}
      {service && <ServiceScope s={service} />}
      {custom && <>
        <div className="mb-3"><label className="form-label fw-semibold">What do you need?</label><input className="form-control" name="title" defaultValue={defaultTitle} required placeholder="e.g. Steam leak in heat exchanger" /></div>
        {categories && <div className="mb-3"><label className="form-label fw-semibold">Closest trade (optional)</label><Select name="category" options={[{ value: '', label: 'Not sure', icon: 'bi-question-circle' }, ...categories.map(c => ({ value: c.id, label: c.name, cat: c.id }))]} /></div>}
      </>}
      <div className="row g-3 mb-3">
        <div className="col-sm-7"><label className="form-label fw-semibold">Plant</label><PlantPicker plants={plants} /></div>
        <div className="col-sm-5"><label className="form-label fw-semibold">Preferred date</label><input type="date" className="form-control" name="date" defaultValue={tomorrow} required /></div>
      </div>
      <label className="form-label fw-semibold">How urgent?</label>
      <div className="row g-2 mb-3">
        {([['Normal', 'Within 72 h', 'normal', 'bi-calendar-check'], ['Urgent', 'Within 24 h', 'urgent', 'bi-clock-history'], ['Emergency', 'Within 4 h', 'emergency', 'bi-exclamation-octagon']] as const).map(([u, d, c, ic]) => (
          <div className="col-4" key={u}><input type="radio" className="urg-input" name="urgency" id={`u${u}`} value={u} defaultChecked={u === urgency} />
            <label className={`urg-opt urg-${c}`} htmlFor={`u${u}`}><i className={`bi ${ic} urg-ic`} /><span className="urg-name">{u}</span><span className="urg-time">Assigned {d.toLowerCase()}</span><i className="bi bi-check-circle-fill urg-ok" /></label></div>
        ))}
      </div>
      <div className="mb-3"><label className="form-label fw-semibold">Describe the problem or work</label><textarea className="form-control" name="description" rows={3} required placeholder="What happened, which machine, anything the engineer should know" /></div>
      <div className="row g-3">
        <div className="col-sm-4"><label className="form-label fw-semibold">People needed</label><input type="number" className="form-control" name="people" min={1} max={200} defaultValue={service?.team ?? 1} /></div>
        <div className="col-sm-8"><label className="form-label fw-semibold">Photos or documents</label><input type="file" className="form-control" name="files" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" /><div className="form-text">Up to 10 MB each.</div></div>
      </div>
    </>
  );
}
