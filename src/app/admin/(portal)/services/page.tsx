import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { asc, ne } from 'drizzle-orm';
import { deleteService, setCategoryActive, setServiceActive } from '@/actions/catalog';
import { db, schema as s } from '@/db';
import { discountFor, OPEN } from '@/lib/format';
import { getBanner, getCatalog, type Catalog } from '@/lib/queries';
import { keepReason } from '@/lib/catalog';
import { AddCategory, AddService, CatalogChoices, EditCategory, EditService } from '@/components/catalog-fields';
import { ActionButton, ActionSwitch, LiveSearch, ScrollToCurrent } from '@/components/interactive';
import { ScopeFacts } from '@/components/request-fields';
import { CategoryLogo, ServiceLogo } from '@/components/service-logos';
import { FoundIn, Hit, Price } from '@/components/ui';

export const metadata = { title: 'Service catalog' };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export default async function Services({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; cat?: string }> }) {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const { q = '', show = 'all', cat } = await searchParams;
  const [catalog, banner, requests, engineers] = await Promise.all([
    getCatalog(), getBanner(),
    db.select({ serviceId: s.requests.serviceId, categoryId: s.requests.categoryId, status: s.requests.status }).from(s.requests),
    db.select({ id: s.employees.id, name: s.employees.name, trade: s.employees.trade, photo: s.employees.photo, skills: s.employees.skills }).from(s.employees).where(ne(s.employees.status, 'removed')).orderBy(asc(s.employees.name)),
  ]);
  const total = catalog.reduce((n, c) => n + c.services.length, 0);
  const visible = catalog.reduce((n, c) => n + (c.active ? c.services.filter(v => v.active).length : 0), 0);
  const uses = (id: string) => requests.filter(r => r.serviceId === id).length;
  const inCat = (c: Catalog[number]) => requests.filter(r => (r.serviceId ? c.services.some(v => v.id === r.serviceId) : r.categoryId === c.id));

  // all categories, or the chosen one; a search looks through all of them
  const needle = q.trim().toLowerCase();
  const wide = !!needle || show !== 'all';
  const current = needle ? undefined : catalog.find(c => c.id === cat);
  const groups = (current ? [current] : catalog).map(c => ({
    c, shown: c.services.filter(v => {
      const live = c.active && v.active;
      return (show === 'all' || (show === 'live') === live) && (!needle || `${v.name} ${v.description} ${v.includes.join(' ')} ${c.name}`.toLowerCase().includes(needle));
    }),
  })).filter(g => !wide || g.shown.length || g.c === current);
  /** This page with one choice changed. A search ends when a category is picked. */
  const href = (to: { show?: string; cat?: string }) => {
    const next = { show, cat: current?.id ?? '', q: to.cat === undefined ? q : '', ...to };
    const p = new URLSearchParams(Object.entries(next).filter(([k, v]) => v && !(k === 'show' && v === 'all')));
    return p.size ? `/admin/services?${p}` : '/admin/services';
  };

  return (
    <CatalogChoices all={catalog.map(c => ({ id: c.id, name: c.name }))} engineers={engineers} promo={banner && { active: banner.active, each: banner.each, percent: banner.percent, discounts: banner.discounts, choices: banner.choices }}>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-grid-3x3-gap" />Service catalog</div>
          <h3>{plural(total, 'service')} in {catalog.length} {catalog.length === 1 ? 'category' : 'categories'}</h3>
          <p>{visible} visible to clients · {total - visible} hidden</p>
        </div>
        <div className="client-hero-actions">
          <AddCategory />
        </div>
      </div>

      <div className="d-flex flex-wrap gap-3 align-items-center mb-3">
        <ul className="nav nav-pills">
          {([['all', 'All', total], ['live', 'Live', visible], ['hidden', 'Hidden', total - visible]] as const).map(([k, l, n]) => (
            <li className="nav-item" key={k}><Link className={`nav-link py-1 ${show === k ? 'active' : 'text-dark'}`} href={href({ show: k })} scroll={false}>{k !== 'all' && <span className={`wf-dot ${k === 'live' ? 'wf-dot-available' : ''}`} />}{l} <span className="badge bg-light text-dark">{n}</span></Link></li>
          ))}
        </ul>
        <LiveSearch className="svc-find ms-auto" action="/admin/services" q={q}>{show !== 'all' && <input type="hidden" name="show" value={show} />}
          <div className="wf-search"><i className="bi bi-search" /><input name="q" defaultValue={q} placeholder="Search all services" aria-label="Search all services" autoComplete="off" /></div>
        </LiveSearch>
      </div>

      {banner?.active && <div className="alert alert-info small py-2"><i className="bi bi-megaphone me-1" />The banner is on, so these prices include its discounts. <Link href="/admin/banner">Open the banner</Link></div>}
      <ScrollToCurrent className="cat-pills mb-3" label="Categories" current={current?.id}>
        <span><Link href={href({ cat: '' })} scroll={false} aria-current={current ? undefined : 'true'} className={`btn btn-sm ${current ? 'btn-outline-secondary' : 'btn-dark'}`}>All</Link></span>
        {catalog.map(c => (
          <span key={c.id}><Link href={href({ cat: c.id })} scroll={false} aria-current={c.id === current?.id ? 'true' : undefined} className={`btn btn-sm ${c.id === current?.id ? 'btn-dark' : 'btn-outline-secondary'} ${c.active ? '' : 'is-off'}`}>
            <CategoryLogo categoryId={c.id} color={c.color} size={22} /> {c.name}{!c.active && <> <i className="bi bi-eye-slash" title="Off, hidden from clients" /></>}
          </Link></span>
        ))}
      </ScrollToCurrent>

      {groups.map(({ c, shown }) => {
        const { services: _, ...own } = c; // the form needs the category alone
        const staff = engineers.filter(e => e.skills.includes(c.id)).length, used = inCat(c), jobs = used.filter(r => OPEN.includes(r.status)).length;
        const on = c.services.filter(v => v.active).length;
        return (
          <section className={`svc-group mb-4 ${c.active ? '' : 'is-off'}`} key={c.id}>
            <div className="svc-group-head svc-admin-head">
              <ServiceLogo categoryId={c.id} color={c.color} size={52} variant="image" eager={!!current} />
              <div className="min-w-0 flex-grow-1">
                <h5 className="fw-bold mb-0"><Hit text={c.name} q={q} /></h5>
                <div className="small text-muted">{c.description ? `${c.description} · ` : ''}{plural(c.services.length, 'service')}</div>
                <div className="svc-facts"><span className={staff ? '' : 'text-danger'}><i className="bi bi-person-gear" />{staff ? plural(staff, 'engineer') : 'No engineers yet'}</span><span><i className="bi bi-briefcase" />{plural(jobs, 'open job')}</span></div>
              </div>
              <div className="svc-cat-actions">
                <ActionSwitch checked={c.active} label={`Offer ${c.name} to clients`} action={setCategoryActive.bind(null, c.id)}
                  confirmOff={`Switch off ${c.name}? Clients will no longer see ${on === 1 ? 'its 1 live service' : `any of its ${on} live services`}.${jobs ? ` ${plural(jobs, 'open job')} will carry on as normal.` : ''} You can switch it back on at any time.`} />
                <EditCategory category={own} deletable={!c.services.length && !used.length} />
                <AddService categoryId={c.id} />
              </div>
            </div>
            {!c.active && <div className="svc-cat-off mb-3"><i className="bi bi-eye-slash" />This category is off, so clients see none of these services. The switches below are kept for when you turn it back on.</div>}
            <div className="row g-3">
              {shown.map(sv => {
                const n = uses(sv.id);
                return (
                  <div className="col-6 col-lg-4 col-xxl-3" key={sv.id}>
                    <div className={`svc-card ${sv.active ? '' : 'is-off'}`}>
                      <h6><Hit text={sv.name} q={q} />{!sv.active && <span className="svc-hidden">Hidden</span>}</h6>
                      <p className="svc-text" title={sv.description}><Hit text={sv.description} q={q} /></p>
                      {sv.includes.map(l => <FoundIn key={l} icon="bi-check2" label="Included" text={l} q={q} />)}
                      <div className="svc-mid"><div><Price value={sv.price} discount={discountFor(banner, sv)} /><ScopeFacts s={sv} /></div><ServiceLogo serviceId={sv.id} categoryId={c.id} color={c.color} size={96} className="svc-pic" eager={!!current} /></div>
                      <div className="svc-uses"><i className="bi bi-clipboard-check" />{plural(n, 'request')}{!sv.includes.length && ' · Scope not added'}</div>
                      <div className="svc-acts">
                        <EditService service={sv} requests={n} />
                        <ActionButton className="btn btn-light svc-del" title="Delete" blocked={keepReason(sv.id, n)} confirmText={`Delete “${sv.name}”? Clients will no longer see it. This cannot be undone.`} action={deleteService.bind(null, sv.id)}><i className="bi bi-trash" /><span className="visually-hidden">Delete {sv.name}</span></ActionButton>
                        <ActionSwitch checked={sv.active} label={`Show ${sv.name} to clients`} action={setServiceActive.bind(null, sv.id)} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {!shown.length && <div className="card"><div className="empty-state py-4"><i className="bi bi-inbox" />{c.services.length ? 'No services match.' : 'No services yet. Clients will see this category once it has a live service.'}</div></div>}
          </section>
        );
      })}
      {!groups.length && <div className="card"><div className="empty-state py-5"><i className="bi bi-search" />{wide ? 'No services match.' : 'No categories yet. Add the first one to start the catalog.'}</div></div>}
    </CatalogChoices>
  );
}
