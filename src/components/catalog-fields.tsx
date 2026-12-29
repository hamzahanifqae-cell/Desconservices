'use client';
/* The category and service forms of the office. They are built in the browser when one is opened: a page with every service would be very heavy with all forms in it. */
import { createContext, useContext, type ReactNode } from 'react';
import { deleteCategory, deleteService, saveCategory, saveService } from '@/actions/catalog';
import { CATEGORY_COLORS, CATEGORY_ICONS, DURATIONS, categoryImage, keepReason, serviceImage } from '@/lib/catalog';
import { fmtDT, photoUrl, promoFor, type Promo } from '@/lib/format';
import type { Catalog } from '@/lib/queries';
import { ActionButton, ModalForm } from './interactive';
import { PhotoField } from './photo';
import { PriceFields } from './price-fields';
import { Select } from './select';
import { Avatar, Opt, Req } from './ui';

type Category = Omit<Catalog[number], 'services'>;
type Service = Catalog[number]['services'][number];
type Choices = { all: { id: string; name: string }[]; engineers: Engineer[]; promo: Promo };
const Choices = createContext<Choices>({ all: [], engineers: [], promo: null });
/** Goes around the buttons below: the categories and engineers their forms offer. */
export const CatalogChoices = ({ children, ...v }: Choices & { children: ReactNode }) => <Choices value={v}>{children}</Choices>;

export type Engineer = { id: string; name: string; trade: string; photo: string | null; skills: string[] };

function Footer({ item, canDelete, reason, what, remove, redirectTo }: { item: { name: string; updatedAt: Date | null; updatedBy: string | null }; canDelete: boolean; reason: string; what: string; remove: () => ReturnType<typeof deleteService>; redirectTo?: string }) {
  return (
    <div className="cat-form-foot">
      <span>{item.updatedAt && <>Last changed {fmtDT(item.updatedAt)} by {item.updatedBy}</>}{!canDelete && <span className="d-block">{reason}</span>}</span>
      {canDelete && <ActionButton className="btn btn-sm btn-outline-danger" confirmText={`Delete “${item.name}”? This cannot be undone.`} action={remove} redirectTo={redirectTo}><i className="bi bi-trash" /> Delete {what}</ActionButton>}
    </div>
  );
}

function CategoryFields({ category, deletable = false }: { category?: Category; deletable?: boolean }) {
  const { all, engineers } = useContext(Choices);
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

function ServiceFields({ service, categoryId, requests = 0 }: { service?: Service; categoryId?: string; requests?: number }) {
  const { all, promo } = useContext(Choices);
  return (
    <>
      <div className="row g-3">
        <div className="col-md-7"><label className="form-label" htmlFor="sv-name">Service name<Req /></label><input id="sv-name" className="form-control" name="name" defaultValue={service?.name} required minLength={2} maxLength={80} /></div>
        <div className="col-md-5"><label className="form-label">Category<Req /></label><Select name="cat" ariaLabel="Category" defaultValue={service?.categoryId ?? categoryId} options={all.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
        <div className="col-12"><label className="form-label" htmlFor="sv-desc">Short description<Req /></label><textarea id="sv-desc" className="form-control" name="desc" rows={2} defaultValue={service?.description} required minLength={5} maxLength={300} /></div>
        <PriceFields price={service?.price ?? null} discount={service?.discount ?? null} promo={promoFor(promo, service?.id ?? '')} choice={promo?.choices[service?.id ?? '']} />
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

export const AddCategory = () => (
  <ModalForm trigger={<><i className="bi bi-folder-plus" /> Add category</>} triggerClass="btn btn-hero" title="Add category" size="modal-lg" action={saveCategory.bind(null, null)} submitLabel="Add category" redirectTo="/admin/services?cat=:id"><CategoryFields /></ModalForm>
);
export const EditCategory = ({ category, deletable }: { category: Category; deletable: boolean }) => (
  <ModalForm trigger={<><i className="bi bi-pencil" /> Edit<span className="visually-hidden"> {category.name}</span></>} triggerClass="btn btn-sm btn-outline-primary" title="Edit category" size="modal-lg" action={saveCategory.bind(null, category.id)} submitLabel="Save"><CategoryFields category={category} deletable={deletable} /></ModalForm>
);
export const AddService = ({ categoryId }: { categoryId: string }) => (
  <ModalForm trigger={<><i className="bi bi-plus-lg" /> Add service</>} triggerClass="btn btn-sm btn-primary" title="Add service" size="modal-lg" action={saveService.bind(null, null)} submitLabel="Add service"><ServiceFields categoryId={categoryId} /></ModalForm>
);
export const EditService = ({ service, requests }: { service: Service; requests: number }) => (
  <ModalForm trigger={<><i className="bi bi-pencil" /> Edit<span className="visually-hidden"> {service.name}</span></>} triggerClass="btn btn-primary" title="Edit service" size="modal-lg" action={saveService.bind(null, service.id)} submitLabel="Save"><ServiceFields service={service} requests={requests} /></ModalForm>
);
