import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { asc } from 'drizzle-orm';
import { deleteService, saveCategory, saveService, setCategoryActive, setServiceActive } from '@/actions/catalog';
import { db, schema as s } from '@/db';
import { OPEN, rupees } from '@/lib/format';
import { getCatalog, type Catalog } from '@/lib/queries';
import { CategoryFields, ServiceFields, keepReason } from '@/components/catalog-fields';
import { ActionButton, ActionSwitch, LiveSearch, ModalForm, ScrollToCurrent } from '@/components/interactive';
import { ScopeFacts } from '@/components/request-fields';
import { ServiceLogo } from '@/components/service-logos';
import { FoundIn, Hit } from '@/components/ui';

export const metadata = { title: 'Service catalog' };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export default async function Services({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; cat?: string }> }) {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const { q = '', show = 'all', cat } = await searchParams;
  const [catalog, requests, engineers] = await Promise.all([
    getCatalog(),
    db.select({ serviceId: s.requests.serviceId, categoryId: s.requests.categoryId, status: s.requests.status }).from(s.requests),
    db.select({ id: s.employees.id, name: s.employees.name, trade: s.employees.trade, photo: s.employees.photo, skills: s.employees.skills }).from(s.employees).orderBy(asc(s.employees.name)),
  ]);
  const total = catalog.reduce((n, c) => n + c.services.length, 0);
  const visible = catalog.reduce((n, c) => n + (c.active ? c.services.filter(v => v.active).length : 0), 0);
  const uses = (id: string) => requests.filter(r => r.serviceId === id).length;
  const inCat = (c: Catalog[number]) => requests.filter(r => (r.serviceId ? c.services.some(v => v.id === r.serviceId) : r.categoryId === c.id));

  // one category at a time; a search or filter looks through all of them
  const needle = q.trim().toLowerCase();
  const wide = !!needle || show !== 'all';
  const current = catalog.find(c => c.id === cat) ?? catalog[0];
  const groups = (wide ? catalog : current ? [current] : []).map(c => ({
    c, shown: c.services.filter(v => {
      const live = c.active && v.active;
      return (show === 'all' || (show === 'live') === live) && (!needle || `${v.name} ${v.description} ${v.includes.join(' ')} ${c.name}`.toLowerCase().includes(needle));
    }),
  })).filter(g => !wide || g.shown.length);
  const href = (k: string) => `/admin/services?${new URLSearchParams({ ...(k !== 'all' && { show: k }), ...(q && { q }), ...(k === 'all' && !q && current && { cat: current.id }) })}`;
  const addService = (catId: string | undefined, cls: string) => catalog.length > 0 && (
    <ModalForm trigger={<><i className="bi bi-plus-lg" /> Add service</>} triggerClass={cls} title="Add service" size="modal-lg" action={saveService.bind(null, null)} submitLabel="Add service"><ServiceFields categoryId={catId} all={catalog} /></ModalForm>
  );

  return (
    <>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-grid-3x3-gap" />Service catalog</div>
          <h3>{plural(total, 'service')} in {catalog.length} {catalog.length === 1 ? 'category' : 'categories'}</h3>
          <p>{visible} visible to clients · {total - visible} hidden</p>
        </div>
        <div className="client-hero-actions">
          <ModalForm trigger={<><i className="bi bi-folder-plus" /> Add category</>} triggerClass="btn btn-hero" title="Add category" size="modal-lg" action={saveCategory.bind(null, null)} submitLabel="Add category" redirectTo="/admin/services?cat=:id"><CategoryFields all={catalog} engineers={engineers} /></ModalForm>
        </div>
      </div>

      <div className="cat-layout">
        <ScrollToCurrent className="card cat-nav" label="Categories" current={wide ? undefined : current?.id}>
          {catalog.map(c => {
            const on = c.services.filter(v => v.active).length, jobs = inCat(c).filter(r => OPEN.includes(r.status)).length;
            return (
              <div key={c.id} className={`cat-nav-row ${!wide && c.id === current?.id ? 'active' : ''} ${c.active ? '' : 'is-off'}`}>
                <Link href={`/admin/services?cat=${c.id}`} scroll={false} aria-current={!wide && c.id === current?.id ? 'true' : undefined}>
                  <ServiceLogo categoryId={c.id} color={c.color} size={38} className="req-logo" />
                  <span><b>{c.name}</b><small>{!c.active ? 'Off · hidden from clients' : !c.services.length ? 'No services yet' : `${on} of ${c.services.length} live`}</small></span>
                </Link>
                <ActionSwitch checked={c.active} label={`Offer ${c.name} to clients`} action={setCategoryActive.bind(null, c.id)}
                  confirmOff={`Switch off ${c.name}? Clients will no longer see ${on === 1 ? 'its 1 live service' : `any of its ${on} live services`}.${jobs ? ` ${plural(jobs, 'open job')} will carry on as normal.` : ''} You can switch it back on at any time.`} />
              </div>
            );
          })}
        </ScrollToCurrent>

        <div className="min-w-0">
          <div className="card mb-3"><div className="card-header d-flex flex-wrap gap-2 align-items-center">
            <ul className="nav nav-pills">
              {([['all', 'All', total], ['live', 'Live', visible], ['hidden', 'Hidden', total - visible]] as const).map(([k, l, n]) => (
                <li className="nav-item" key={k}><Link className={`nav-link py-1 ${show === k ? 'active' : 'text-dark'}`} href={href(k)} scroll={false}>{k !== 'all' && <span className={`wf-dot ${k === 'live' ? 'wf-dot-available' : ''}`} />}{l} <span className="badge bg-light text-dark">{n}</span></Link></li>
              ))}
            </ul>
            <LiveSearch className="ms-auto" action="/admin/services" q={q}>{show !== 'all' && <input type="hidden" name="show" value={show} />}
              <div className="wf-search"><i className="bi bi-search" /><input name="q" defaultValue={q} placeholder="Search all services" aria-label="Search all services" autoComplete="off" /></div>
            </LiveSearch>
          </div></div>

          {groups.map(({ c, shown }) => {
            const staff = engineers.filter(e => e.skills.includes(c.id)).length, used = inCat(c), jobs = used.filter(r => OPEN.includes(r.status)).length;
            return (
              <section className="card svc-cat mb-3" key={c.id}>
                <div className="svc-cat-head">
                  <ServiceLogo categoryId={c.id} color={c.color} size={48} className="req-logo" />
                  <div className="min-w-0 flex-grow-1">
                    <h5 className="client-name mb-0"><Hit text={c.name} q={q} /></h5>
                    {c.description && <div className="client-sub text-wrap">{c.description}</div>}
                    <div className="svc-facts"><span className={staff ? '' : 'text-danger'}><i className="bi bi-person-gear" />{staff ? plural(staff, 'engineer') : 'No engineers yet'}</span><span><i className="bi bi-briefcase" />{plural(jobs, 'open job')}</span></div>
                  </div>
                  <div className="svc-cat-actions">
                    <ModalForm trigger={<><i className="bi bi-pencil" /> Edit<span className="visually-hidden"> {c.name}</span></>} triggerClass="btn btn-sm btn-outline-primary" title="Edit category" size="modal-lg" action={saveCategory.bind(null, c.id)} submitLabel="Save"><CategoryFields category={c} all={catalog} engineers={engineers} deletable={!c.services.length && !used.length} /></ModalForm>
                    {addService(c.id, 'btn btn-sm btn-primary')}
                  </div>
                </div>
                {!c.active && <div className="svc-cat-off"><i className="bi bi-eye-slash" />This category is off, so clients see none of these services. The switches below are kept for when you turn it back on.</div>}
                <ul className={`svc-list ${c.active ? '' : 'cat-off'}`}>{shown.map(sv => {
                  const n = uses(sv.id);
                  return (
                    <li key={sv.id} className={sv.active ? '' : 'is-off'}>
                      <ServiceLogo serviceId={sv.id} categoryId={c.id} color={c.color} size={42} className="req-logo" />
                      <div className="min-w-0 flex-grow-1">
                        <div className="svc-name"><Hit text={sv.name} q={q} />{!sv.active && <span className="svc-hidden">Hidden</span>}</div>
                        <div className="client-sub svc-desc" title={sv.description}><Hit text={sv.description} q={q} /></div>
                        {sv.includes.map(l => <FoundIn key={l} icon="bi-check2" label="Included" text={l} q={q} />)}
                        <div className="svc-meta"><ScopeFacts s={sv} /><div className="svc-facts"><span className={sv.price ? 'svc-has-price' : ''}><i className="bi bi-tag" />{sv.price ? `From ${rupees(sv.price)}` : 'Price on request'}</span><span><i className="bi bi-clipboard-check" />{plural(n, 'request')}</span>{!sv.includes.length && <span className="svc-todo"><i className="bi bi-info-circle" />Scope not added</span>}</div></div>
                      </div>
                      <ModalForm trigger={<><i className="bi bi-pencil" /><span className="visually-hidden">Edit {sv.name}</span></>} triggerClass="btn btn-sm btn-light svc-edit" title="Edit service" size="modal-lg" action={saveService.bind(null, sv.id)} submitLabel="Save"><ServiceFields service={sv} all={catalog} requests={n} /></ModalForm>
                      <ActionButton className="btn btn-sm btn-light svc-edit svc-del" title="Delete" blocked={keepReason(sv.id, n)} confirmText={`Delete “${sv.name}”? Clients will no longer see it. This cannot be undone.`} action={deleteService.bind(null, sv.id)}><i className="bi bi-trash" /><span className="visually-hidden">Delete {sv.name}</span></ActionButton>
                      <ActionSwitch checked={sv.active} label={`Show ${sv.name} to clients`} action={setServiceActive.bind(null, sv.id)} />
                    </li>
                  );
                })}
                  {!shown.length && <li className="svc-none"><i className="bi bi-inbox" />No services yet. Clients will see this category once it has a live service.</li>}
                </ul>
              </section>
            );
          })}
          {!groups.length && <div className="card"><div className="empty-state py-5"><i className="bi bi-search" />{wide ? 'No services match.' : 'No categories yet. Add the first one to start the catalog.'}</div></div>}
        </div>
      </div>
    </>
  );
}
