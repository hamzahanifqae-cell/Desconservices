/* The fields of the category and service forms (no hooks, so they can render in server components). */
import { deleteCategory, deleteService } from '@/actions/catalog';
import { CATEGORY_COLORS, CATEGORY_ICONS, CORE_SERVICES, DURATIONS, categoryImage, serviceImage } from '@/lib/catalog';
import { fmtDT, MAX_PRICE, photoUrl } from '@/lib/format';
import type { Catalog } from '@/lib/queries';
import { ActionButton } from './interactive';
import { PhotoField } from './photo';
import { Select } from './select';
import { Avatar, Opt, Req } from './ui';

type Category = Catalog[number];
export type Engineer = { id: string; name: string; trade: string; photo: string | null; skills: string[] };

function Footer({ item, canDelete, reason, what, remove, redirectTo }: { item: { name: string; updatedAt: Date | null; updatedBy: string | null }; canDelete: boolean; reason: string; what: string; remove: () => ReturnType<typeof deleteService>; redirectTo?: string }) {
  return (
    <div className="cat-form-foot">
      <span>{item.updatedAt && <>Last changed {fmtDT(item.updatedAt)} by {item.updatedBy}</>}{!canDelete && <span className="d-block">{reason}</span>}</span>
      {canDelete && <ActionButton className="btn btn-sm btn-outline-danger" confirmText={`Delete “${item.name}”? This cannot be undone.`} action={remove} redirectTo={redirectTo}><i className="bi bi-trash" /> Delete {what}</ActionButton>}
    </div>
  );
}

export function CategoryFields({ category, all, engineers, deletable = false }: { category?: Category; all: Category[]; engineers: Engineer[]; deletable?: boolean }) {
  const others = all.filter(c => c.id !== category?.id);
  const at = category ? all.findIndex(c => c.id === category.id) : all.length;
  return (
    <>
      <div className="row g-3">
        <div className="col-md-7"><label className="form-label" htmlFor="cat-name">Category name<Req /></label><input id="cat-name" className="form-control" name="name" defaultValue={category?.name} required minLength={2} maxLength={60} placeholder="e.g. Fire & Safety Systems" /></div>
        <div className="col-md-5"><label className="form-label">Show it<Req /></label><Select name="after" ariaLabel="Position" defaultValue={all[at - 1]?.id ?? ''} options={[{ value: '', label: 'First' }, ...others.map(c => ({ value: c.id, label: `After ${c.name}` }))]} /></div>
        <div className="col-12"><label className="form-label" htmlFor="cat-desc">Short description <span className="text-muted fw-normal">(clients see this)</span><Opt /></label><input id="cat-desc" className="form-control" name="desc" defaultValue={category?.description} maxLength={160} placeholder="e.g. Alarms, sprinklers and fire pumps" /></div>
        <div className="col-12"><PhotoField label="Picture" square icon="bi-image" current={category ? categoryImage(category.id, category.image) : null} hint="Without a picture, the icon and colour below are shown." /></div>
        <fieldset className="col-12"><legend className="form-label">Icon<Req /></legend><div className="cat-icons">
          {CATEGORY_ICONS.map(ic => <label key={ic} title={ic.slice(3).replace(/-/g, ' ')}><input type="radio" name="icon" value={ic} defaultChecked={ic === (category?.icon ?? 'bi-tools')} aria-label={ic.slice(3).replace(/-/g, ' ')} /><span><i className={`bi ${ic}`} /></span></label>)}
        </div></fieldset>
        <fieldset className="col-12"><legend className="form-label">Colour<Req /></legend><div className="cat-colors">
          {CATEGORY_COLORS.map((c, i) => <label key={c}><input type="radio" name="color" value={c} defaultChecked={c === (category?.color ?? CATEGORY_COLORS[0])} aria-label={`Colour ${i + 1}`} /><span style={{ background: c }}><i className="bi bi-check-lg" /></span></label>)}
        </div></fieldset>
        <fieldset className="col-12"><legend className="form-label">Who can do this work?<Opt /></legend>
          <div className="cat-team">{engineers.map(e => (
            <label key={e.id}><input type="checkbox" className="form-check-input" name="team" value={e.id} defaultChecked={!!category && e.skills.includes(category.id)} /><Avatar name={e.name} photo={photoUrl(e)} size="sm" /><span><b>{e.name}</b><small>{e.trade}</small></span></label>
          ))}</div>
          <div className="form-text">These people are suggested first when you assign a job in this category.</div>
        </fieldset>
      </div>
      {category && <Footer item={category} what="category" canDelete={deletable} reason="In use, so it can’t be deleted. Switch it off to hide it." remove={deleteCategory.bind(null, category.id)} redirectTo="/admin/services" />}
    </>
  );
}

/** Why a service must stay, or undefined when it can be deleted. The action checks the same again. */
export const keepReason = (id: string, requests: number) => CORE_SERVICES[id] ? `Used by ${CORE_SERVICES[id]}, so it can’t be deleted. Switch it off to hide it.`
  : requests ? `Used in ${requests} ${requests === 1 ? 'request' : 'requests'}, so it can’t be deleted. Switch it off to hide it.` : undefined;

export function ServiceFields({ service, categoryId, all, requests = 0 }: { service?: Category['services'][number]; categoryId?: string; all: Category[]; requests?: number }) {
  return (
    <>
      <div className="row g-3">
        <div className="col-md-7"><label className="form-label" htmlFor="sv-name">Service name<Req /></label><input id="sv-name" className="form-control" name="name" defaultValue={service?.name} required minLength={2} maxLength={80} /></div>
        <div className="col-md-5"><label className="form-label">Category<Req /></label><Select name="cat" ariaLabel="Category" defaultValue={service?.categoryId ?? categoryId} options={all.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
        <div className="col-12"><label className="form-label" htmlFor="sv-desc">Short description<Req /></label><textarea id="sv-desc" className="form-control" name="desc" rows={2} defaultValue={service?.description} required minLength={5} maxLength={300} /></div>
        <div className="col-12"><label className="form-label" htmlFor="sv-price">Starting price in rupees<Opt /></label><input id="sv-price" type="number" inputMode="numeric" className="form-control" name="price" min={1} max={MAX_PRICE} step={1} defaultValue={service?.price ?? ''} placeholder="e.g. 25000" />
          <div className="form-text">Clients see “From Rs …” on the service card. Leave it empty to show “Price on request”.</div></div>
        <div className="col-md-7"><label className="form-label">Usual duration<Opt /></label><Select name="duration" ariaLabel="Usual duration" defaultValue={service?.duration ?? ''} options={[{ value: '', label: 'Not set' }, ...DURATIONS.map(d => ({ value: d, label: d }))]} /></div>
        <div className="col-md-5"><label className="form-label" htmlFor="sv-team">Usual team size<Req /></label><input id="sv-team" type="number" className="form-control" name="team" min={1} max={200} defaultValue={service?.team ?? 1} required /></div>
        <div className="col-12"><label className="form-label" htmlFor="sv-inc">What&apos;s included <span className="text-muted fw-normal">(one per line)</span><Opt /></label><textarea id="sv-inc" className="form-control" name="includes" rows={4} defaultValue={service?.includes.join('\n')} placeholder={'Site inspection\nInstallation and testing\nTest report'} /></div>
        <div className="col-12"><label className="form-label" htmlFor="sv-prep">What the client should have ready<Opt /></label><textarea id="sv-prep" className="form-control" name="prepare" rows={2} maxLength={400} defaultValue={service?.prepare} placeholder="e.g. Shutdown window, work permit and lifting equipment" /></div>
        <div className="col-12"><PhotoField label="Picture" square icon="bi-image" current={service ? serviceImage(service.id, service.image) : null} hint="Without a picture, the category’s picture is shown." /></div>
      </div>
      {service && <Footer item={service} what="service" canDelete={!keepReason(service.id, requests)} remove={deleteService.bind(null, service.id)} reason={keepReason(service.id, requests) ?? ''} />}
    </>
  );
}
