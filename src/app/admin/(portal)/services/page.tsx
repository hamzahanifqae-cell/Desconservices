import Link from 'next/link';
import { count } from 'drizzle-orm';
import { addService, toggleService } from '@/actions/portal';
import { db, schema as s } from '@/db';
import { getCatalog } from '@/lib/queries';
import { ActionSwitch, ModalForm } from '@/components/interactive';
import { ServiceLogo } from '@/components/service-logos';
import { Select } from '@/components/select';

export const metadata = { title: 'Service catalog' };

export default async function Services({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { q = '', show = 'all' } = await searchParams;
  const [catalog, used] = await Promise.all([
    getCatalog(),
    db.select({ id: s.requests.serviceId, n: count() }).from(s.requests).groupBy(s.requests.serviceId),
  ]);
  const uses = new Map(used.map(u => [u.id, Number(u.n)]));
  const all = catalog.flatMap(c => c.services);
  const live = all.filter(v => v.active).length;
  const needle = q.toLowerCase();
  const cats = catalog.map(c => ({
    ...c,
    shown: c.services.filter(v => (show === 'all' || (show === 'live' ? v.active : !v.active)) && (!needle || `${v.name} ${v.description} ${c.name}`.toLowerCase().includes(needle))),
  })).filter(c => c.shown.length || (!needle && show === 'all'));
  const href = (k: string) => `/admin/services?show=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`;

  return (
    <>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-grid-3x3-gap" />Service catalog</div>
          <h3>{all.length} services in {catalog.length} trades</h3>
          <p>{live} live · {all.length - live} hidden · switch a service off to hide it from clients straight away</p>
        </div>
        <div className="client-hero-actions">
          <ModalForm trigger={<><i className="bi bi-plus-lg" /> Add service</>} triggerClass="btn btn-hero" title="Add service" action={addService} submitLabel="Add service">
            <div className="mb-3"><label className="form-label">Category</label><Select name="cat" options={catalog.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
            <div className="mb-3"><label className="form-label">Service name</label><input className="form-control" name="name" required /></div>
            <div><label className="form-label">Short description</label><textarea className="form-control" name="desc" rows={2} required /></div>
          </ModalForm>
        </div>
      </div>

      <div className="card mb-3"><div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">
          {([['all', 'All', all.length], ['live', 'Live', live], ['hidden', 'Hidden', all.length - live]] as const).map(([k, l, n]) => (
            <li className="nav-item" key={k}><Link className={`nav-link py-1 ${show === k ? 'active' : 'text-dark'}`} href={href(k)}>{k !== 'all' && <span className={`wf-dot ${k === 'live' ? 'wf-dot-available' : ''}`} />}{l} <span className="badge bg-light text-dark">{n}</span></Link></li>
          ))}
        </ul>
        <form className="ms-auto" action="/admin/services"><input type="hidden" name="show" value={show} />
          <div className="wf-search"><i className="bi bi-search" /><input name="q" defaultValue={q} placeholder="Search services" /></div>
        </form>
      </div></div>

      <div className="row g-3">{cats.map(c => {
        const on = c.services.filter(v => v.active).length;
        return (
          <div className="col-lg-6 col-xxl-4" key={c.id}><div className="card h-100 svc-cat">
            <div className="svc-cat-head">
              <ServiceLogo categoryId={c.id} color={c.color} size={48} variant="image" className="req-logo" />
              <div className="min-w-0 flex-grow-1">
                <div className="client-name">{c.name}</div>
                <div className="client-sub">{on} of {c.services.length} live</div>
                <div className="svc-cat-bar"><span style={{ width: `${c.services.length ? (on / c.services.length) * 100 : 0}%` }} /></div>
              </div>
            </div>
            <ul className="svc-list">{c.shown.map(sv => (
              <li key={sv.id} className={sv.active ? '' : 'is-off'}>
                <ServiceLogo serviceId={sv.id} categoryId={c.id} color={c.color} size={36} className="req-logo" />
                <div className="min-w-0 flex-grow-1">
                  <div className="svc-name">{sv.name}{!sv.active && <span className="svc-hidden">Hidden</span>}</div>
                  <div className="client-sub svc-desc" title={sv.description}>{sv.description}</div>
                  <div className="svc-uses"><i className="bi bi-clipboard-check" />{uses.get(sv.id) ?? 0} {uses.get(sv.id) === 1 ? 'request' : 'requests'}</div>
                </div>
                <ActionSwitch checked={sv.active} label={`Show ${sv.name} to clients`} action={toggleService.bind(null, sv.id)} />
              </li>))}
              {!c.shown.length && <li className="text-muted small justify-content-center py-3">No services here.</li>}
            </ul>
          </div></div>
        );
      })}
      {!cats.length && <div className="col-12"><div className="card"><div className="empty-state py-5"><i className="bi bi-search" />No services match.</div></div></div>}
      </div>
    </>
  );
}
