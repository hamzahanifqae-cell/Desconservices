'use client';
/* The fields of the "request a service" form. What a client types is kept until the request is sent. */
import { WithDraft } from './drafts';
import { draftKind } from '@/lib/draft-steps';
import { Breakdown, Opt, Price, Req } from './ui';
import { EmergencyTerms, FilesInput, PreferredDate } from './fields';
import type { FormService } from '@/lib/queries';
import { AMC_SERVICE, CONTRACT_MONTHS, contractPeriod, dateInput, priceTag, TARGET } from '@/lib/format';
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

type FieldsProps = {
  plants: { id: string; name: string }[];
  service?: FormService;
  custom?: boolean; defaultTitle?: string; categories?: { id: string; name: string }[]; urgency?: string;
  /** The saved values, when a request is being corrected. */
  edit?: { plantId: string; day: string; description: string; people: number; contractMonths: number | null; termsAccepted: boolean };
  /** A yearly contract: also asks how long it should run. */
  amc?: boolean;
};

export function RequestFields(p: FieldsProps) {
  const amc = p.amc ?? p.service?.id === AMC_SERVICE;
  return (
    <WithDraft kind={draftKind({ serviceId: p.service?.id, amc, emergency: p.urgency === 'Emergency' })} off={!!p.edit}>
      {was => <Fields {...p} amc={amc} was={was} />}
    </WithDraft>
  );
}

/** `was`: the kept values of an unfinished request. */
function Fields({ plants, service, custom, defaultTitle, categories, edit, amc, was, ...p }: FieldsProps & { was: Record<string, string> }) {
  const urgency = ['Normal', 'Urgent', 'Emergency'].includes(was.urgency) ? was.urgency : p.urgency ?? 'Normal';
  const day = edit?.day ?? (was.date >= dateInput(new Date()) ? was.date : undefined); // a kept day that has passed is chosen again
  return (
    <>
      <input type="hidden" name="serviceId" value={service?.id ?? ''} />
      <input type="hidden" name="custom" value={custom ? '1' : ''} />
      {service && !edit && <input type="hidden" name="seenPrice" value={priceTag(service.price, service.discount)} />}
      {service && (
        <div className="d-flex align-items-center gap-2 p-2 rounded mb-3" style={{ background: 'var(--ff-bg)' }}>
          <ServiceLogo serviceId={service.id} categoryId={service.catId} color={service.color} size={52} />
          <div className="min-w-0"><div className="fw-bold text-dark"><Breakdown text={service.name} /></div><div className="small text-muted">{service.catName} · <Price value={service.price} discount={service.discount} /></div><ScopeFacts s={service} /></div>
        </div>
      )}
      {service && <p className="small text-muted d-lg-none">{service.description}</p>}
      {service && <ServiceScope s={service} />}
      {custom && <>
        <div className="mb-3"><label className="form-label fw-semibold">What do you need?<Req /></label><input className="form-control" name="title" defaultValue={was.title ?? defaultTitle} required placeholder="e.g. Steam leak in heat exchanger" /></div>
        {categories && <div className="mb-3"><label className="form-label fw-semibold">Closest trade<Opt /></label><Select name="category" defaultValue={was.category} options={[{ value: '', label: 'Not sure', icon: 'bi-question-circle' }, ...categories.map(c => ({ value: c.id, label: c.name, cat: c.id }))]} /></div>}
      </>}
      <div className="row g-3 mb-3">
        <div className={amc ? 'col-12' : 'col-sm-7'}><label className="form-label fw-semibold">Plant<Req /></label><PlantPicker plants={plants} current={edit?.plantId ?? was.plantId} was={was} /></div>
        {amc && <div className="col-sm-7"><label className="form-label fw-semibold">Contract duration<Req /></label><Select name="contractMonths" ariaLabel="Contract duration" defaultValue={String(edit?.contractMonths ?? (was.contractMonths || 12))} options={CONTRACT_MONTHS.map(m => ({ value: String(m), label: contractPeriod(m), icon: 'bi-calendar-range' }))} /></div>}
        <div className="col-sm-5"><label className="form-label fw-semibold">{amc ? 'Preferred start date' : 'Preferred date'}<Req /></label><PreferredDate urgency={urgency} day={day} /></div>
      </div>
      <label className="form-label fw-semibold">How urgent?<Req /></label>
      <div className="row g-2 mb-3">
        {([['Normal', 'normal', 'bi-calendar-check'], ['Urgent', 'urgent', 'bi-clock-history'], ['Emergency', 'emergency', 'bi-exclamation-octagon']] as const).map(([u, c, ic]) => (
          <div className="col-4" key={u}><input type="radio" className="urg-input" name="urgency" id={`u${u}`} value={u} defaultChecked={u === urgency} />
            <label className={`urg-opt urg-${c}`} htmlFor={`u${u}`}><i className={`bi ${ic} urg-ic`} /><span className="urg-name">{u}</span>{TARGET[u] && <span className="urg-time">Assigned {TARGET[u]}</span>}<i className="bi bi-check-circle-fill urg-ok" /></label></div>
        ))}
      </div>
      <div className="mb-3"><label className="form-label fw-semibold">{amc ? 'What should the contract cover?' : 'Describe the problem or work'}<Req /></label><textarea className="form-control" name="description" rows={3} defaultValue={edit?.description ?? was.description} required placeholder={amc ? 'Which machines, and how often we should visit' : 'What happened, which machine, anything the engineer should know'} /></div>
      <div className="row g-3">
        <div className="col-sm-4"><label className="form-label fw-semibold">People needed<Req /></label><input type="number" className="form-control" name="people" min={1} max={200} defaultValue={edit?.people ?? (was.people || service?.team || 1)} required /></div>
        {!edit && <div className="col-sm-8"><label className="form-label fw-semibold">Photos or documents<Opt /></label><FilesInput name="files" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" /></div>}
      </div>
      {!edit?.termsAccepted && <EmergencyTerms urgency={urgency} />}
    </>
  );
}
