import type { ReactNode } from 'react';
import { addMySite, changeMyPassword, removeMyClientPhoto, saveMyDetails, setMyClientPhoto } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { CITIES, clientPhoto } from '@/lib/format';
import { nameError } from '@/lib/validate';
import { ProfileProgress, profileSteps } from '@/components/profile-progress';
import { NameInput, PhoneInput } from '@/components/fields';
import { ModalForm } from '@/components/interactive';
import { Select, SiteFields } from '@/components/select';
import { PhotoEditor } from '@/components/photo';
import { Opt, Req } from '@/components/ui';

export const metadata = { title: 'My profile' };

export default async function Profile() {
  const c = await requireClient();
  const editButton = (trigger: ReactNode, className: string) => (
    <ModalForm trigger={trigger} triggerClass={className} title="Edit your details" action={saveMyDetails} submitLabel="Save">
      <div className="mb-3"><label className="form-label fw-semibold">Company<Req /></label><input className="form-control" name="name" defaultValue={c.name} required minLength={2} maxLength={100} /></div>
      <div className="mb-3"><label className="form-label fw-semibold">Your name<Req /></label><NameInput name="contactName" defaultValue={nameError(c.contactName) ? '' : c.contactName} required placeholder="Full name" /></div>
      <div className="mb-3"><label className="form-label fw-semibold">Phone<Opt /></label><PhoneInput name="phone" defaultValue={c.phone} /></div>
      <div className="mb-3"><label className="form-label fw-semibold">Your role<Opt /></label><input className="form-control" name="contactRole" defaultValue={c.contactRole} maxLength={100} placeholder="e.g. Maintenance Manager" /></div>
      <div className="mb-3"><label className="form-label fw-semibold">City<Opt /></label><Select name="city" ariaLabel="City" defaultValue={c.city} placeholder="Choose your city" options={CITIES.map(v => ({ value: v, label: v, icon: 'bi-geo-alt' }))} /></div>
      <div><label className="form-label fw-semibold">Industry<Opt /></label><input className="form-control" name="industry" defaultValue={c.industry} maxLength={100} placeholder="e.g. Food processing" /></div>
    </ModalForm>
  );
  const addSite = (className: string) => (
    <ModalForm trigger={<><i className="bi bi-plus-lg" /> Add site</>} triggerClass={className} title="Add a site" action={addMySite} submitLabel="Add site"><div className="d-grid gap-2"><SiteFields /></div></ModalForm>
  );
  const details: [string, string, string][] = [
    ['bi-person', 'Your name', c.contactName], ['bi-person-badge', 'Your role', c.contactRole], ['bi-telephone', 'Phone', c.phone],
    ['bi-geo-alt', 'City', c.city], ['bi-buildings', 'Company', c.name], ['bi-briefcase', 'Industry', c.industry],
  ];
  const { steps, ready, percent, next } = profileSteps(c);
  return (
    <>
      <div className="card pf-top">
        <div className="pf-cover" />
        <div className="pf-head">
          <PhotoEditor name={c.name} photo={clientPhoto(c)} save={setMyClientPhoto} remove={removeMyClientPhoto} />
          <div className="pf-who">
            <h2>{c.name}</h2>
            <div className="pf-meta">
              {c.contactName !== c.name && <span><i className="bi bi-person" />{c.contactName}</span>}
              <span><i className="bi bi-envelope" />{c.email}</span>
              {c.city && <span><i className="bi bi-geo-alt" />{c.city}</span>}
            </div>
          </div>
          {editButton(<><i className="bi bi-pencil" /> Edit details</>, 'btn btn-primary pf-edit')}
        </div>
        <details className={`pf-done ${next ? '' : 'full'}`} open={!!next}>
          <summary>
            <ProfileProgress p={{ steps, ready, percent, next }} />
            <i className="bi bi-chevron-down pf-chev" />
          </summary>
          <ol className="pf-steps">{steps.map(([label, why, ok], n) => (
            <li key={label} className={ok ? 'ok' : ''}><span className="pf-tick">{ok ? <i className="bi bi-check-lg" /> : n + 1}</span>
              <div className="flex-grow-1 min-w-0"><b>{label}</b><small>{ok ? 'Done' : why}</small></div>
              {!ok && (n === steps.length - 1 ? addSite('pf-add') : editButton(<><i className="bi bi-plus-lg" /> Add<span className="visually-hidden"> {label}</span></>, 'pf-add'))}</li>
          ))}</ol>
        </details>
      </div>

      <div className="row g-3">
        <div className="col-lg-7"><div className="card h-100">
          <div className="card-header">Your details</div>
          <div className="card-body pf-grid">
            {details.map(([icon, label, value]) => (
              <div key={label} className={`pf-item ${value ? '' : 'pf-empty'}`}><span className="plant-ic"><i className={`bi ${icon}`} /></span>
                <div className="min-w-0"><small>{label}</small>{value ? <b>{value}</b> : editButton(<><i className="bi bi-plus-lg" /> Add<span className="visually-hidden"> {label}</span></>, 'pf-add')}</div></div>
            ))}
          </div>
        </div></div>

        <div className="col-lg-5 d-flex flex-column gap-3">
          <div className="card flex-grow-1">
            <div className="card-header d-flex justify-content-between align-items-center"><span>Your sites{c.plants.length > 0 && <span className="pf-count">{c.plants.length}</span>}</span>
              {c.plants.length > 0 && addSite('btn btn-sm btn-outline-primary')}</div>
            <div className="card-body">
              {c.plants.map(p => (
                <div key={p.id} className="plant-row"><span className="plant-ic"><i className="bi bi-buildings" /></span>
                  <div className="flex-grow-1 min-w-0"><div className="fw-medium text-dark text-break">{p.name}</div><div className="small text-muted text-break">{p.address}, {p.city}</div></div></div>
              ))}
              {!c.plants.length && (
                <div className="pf-nosite"><span className="plant-ic"><i className="bi bi-geo-alt" /></span><b>No sites yet</b>
                  <p>Add the places where our engineers will come. You can also do it with your first request.</p>{addSite('btn btn-sm btn-primary')}</div>
              )}
            </div>
          </div>
          <div className="card"><div className="card-body pf-pass">
            <span className="plant-ic"><i className="bi bi-shield-lock" /></span>
            <div className="flex-grow-1 min-w-0"><b>Password</b><small>Changing it signs out your other devices.</small></div>
            <ModalForm trigger={<><i className="bi bi-key" /> Change<span className="visually-hidden"> password</span></>} triggerClass="btn btn-sm btn-outline-primary text-nowrap" title="Change password" action={changeMyPassword} submitLabel="Change password">
              <input type="hidden" name="username" autoComplete="username" value={c.email} readOnly />
              <div className="mb-3"><label className="form-label fw-semibold">Current password<Req /></label><input type="password" className="form-control" name="current" required autoComplete="current-password" /></div>
              <div className="mb-3"><label className="form-label fw-semibold">New password<Req /></label><input type="password" className="form-control" name="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></div>
              <div><label className="form-label fw-semibold">Type it again<Req /></label><input type="password" className="form-control" name="passwordConfirm" required minLength={8} autoComplete="new-password" placeholder="The same password" /></div>
            </ModalForm>
          </div></div>
        </div>
      </div>
    </>
  );
}
