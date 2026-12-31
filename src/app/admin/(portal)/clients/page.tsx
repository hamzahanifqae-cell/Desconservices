import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { asc, desc } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { getActivity, getRequests, getTopClients } from '@/lib/queries';
import { OPEN, ago, avg, clientPhoto, fmtDate } from '@/lib/format';
import { Chip, ClientCell, ClientTile, EmptyRow, FoundIn, Hit, Stars } from '@/components/ui';
import { LiveSearch } from '@/components/interactive';
import { blockButton, blockedChip } from '@/components/blocking';
import { ClientApplications } from '@/components/client-applications';
import { ClientActivity, TopClients } from '@/components/client-activity';
import { AddClient } from '@/components/client-invite';

export const metadata = { title: 'Clients' };

export default async function Clients({ searchParams }: { searchParams: Promise<{ tab?: string; id?: string; q?: string }> }) {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const { tab = 'companies', id, q = '' } = await searchParams;
  const [clients, plants, contracts, R, applications] = await Promise.all([
    db.select().from(s.clients).orderBy(asc(s.clients.name)),
    db.select().from(s.plants),
    db.select().from(s.contracts),
    getRequests(),
    db.select().from(s.clientApplications).orderBy(desc(s.clientApplications.createdAt)),
  ]);
  const pending = applications.filter(a => a.status === 'pending').length;
  const showApps = tab === 'applications', showActivity = tab === 'activity', showTop = tab === 'top', companies = !showApps && !showActivity && !showTop;
  const [activity, top] = await Promise.all([getActivity(), showTop ? getTopClients() : []]);
  const unfinished = activity.filter(a => !a.submittedAt).length;
  const needle = q.trim().toLowerCase();
  const rows = clients.map(c => {
    const rs = R.filter(r => r.clientId === c.id);
    const open = rs.filter(r => OPEN.includes(r.status));
    const ps = plants.filter(p => p.clientId === c.id);
    const last = rs.reduce<Date | null>((m, r) => { const d = new Date(r.createdAt); return !m || d > m ? d : m; }, null);
    return { c, rs, open, ps, last, emergency: open.some(r => r.urgency === 'Emergency'), rated: rs.filter(r => r.rating).map(r => r.rating!), ct: contracts.filter(k => k.clientId === c.id) };
  }).filter(x => !needle || `${x.c.name} ${x.c.industry} ${x.c.city} ${x.c.contactName} ${x.c.email} ${x.ps.map(p => `${p.name} ${p.city}`).join(' ')}`.toLowerCase().includes(needle));
  const empty = !(showApps ? applications : showActivity ? activity : showTop ? top : rows).length;

  return (
    <div className={`card ${empty ? 'card-none' : ''}`}>
      <div className="card-header d-flex flex-wrap gap-2 align-items-center">
        <ul className="nav nav-pills">
          <li className="nav-item"><Link className={`nav-link py-1 ${companies ? 'active' : 'text-dark'}`} href="/admin/clients">Companies <span className="badge bg-light text-dark">{clients.length}</span></Link></li>
          <li className="nav-item"><Link className={`nav-link py-1 ${showApps ? 'active' : 'text-dark'}`} href="/admin/clients?tab=applications">Signup requests <span className={`badge ${pending ? 'bg-danger text-white' : 'bg-light text-dark'}`}>{pending || applications.length}</span></Link></li>
          <li className="nav-item"><Link className={`nav-link py-1 ${showActivity ? 'active' : 'text-dark'}`} href="/admin/clients?tab=activity">Client activity <span className={`badge ${unfinished ? 'bg-warning text-dark' : 'bg-light text-dark'}`} title="Unfinished requests">{unfinished}</span></Link></li>
          <li className="nav-item"><Link className={`nav-link py-1 ${showTop ? 'active' : 'text-dark'}`} href="/admin/clients?tab=top">Top clients</Link></li>
        </ul>
        {id && showApps ? <span className="small text-muted ms-2"><i className="bi bi-bell me-1" />Opened from notification · #{id}</span> : null}
        {companies && <LiveSearch className="ms-auto" action="/admin/clients" q={q}><input className="form-control form-control-sm" style={{ maxWidth: 260 }} name="q" defaultValue={q} placeholder="Search company, contact, plant" autoComplete="off" /></LiveSearch>}
        {/* on a phone with an empty list, the button comes under the message instead, the same on every tab */}
        <div className={`add-wide ${companies ? '' : 'ms-auto'} ${empty ? 'd-none d-lg-block' : ''}`}><AddClient /></div>
      </div>
      {showApps ? (
        <ClientApplications items={applications} />
      ) : showActivity ? <ClientActivity rows={activity} /> : showTop ? <TopClients rows={top} /> : (<>
        <ul className="app-items d-lg-none">
          {rows.map(({ c, rs, open, ps, emergency, ct }) => (
            <li key={c.id} className={`app-item ${emergency ? 'urg-row-Emergency' : ''}`}>
              <ClientTile name={c.name} photo={clientPhoto(c)} />
              <div className="app-item-main">
                <Link href={`/admin/requests?client=${encodeURIComponent(c.id)}`} className="app-item-title"><Hit text={c.name} q={q} /></Link>
                <div className="app-item-sub"><Hit text={c.contactName} q={q} />{c.contactRole && `, ${c.contactRole}`}</div>
                <FoundIn icon="bi-briefcase" label="Industry" text={c.industry} q={q} /><FoundIn icon="bi-geo-alt" label="City" text={c.city} q={q} /><FoundIn icon="bi-envelope" text={c.email} q={q} />
                <div className="app-item-tags">{c.blockedAt && blockedChip(c.blockedAt)}{emergency && <Chip cls="bad" icon="bi-exclamation-octagon-fill">Emergency</Chip>}<Chip cls={open.length ? 'info' : ''}>{open.length} open · {rs.length} total</Chip>{ct.length > 0 && <Chip cls="good" icon="bi-shield-check">{ct.length} AMC</Chip>}</div>
                <div className="app-item-line"><i className="bi bi-buildings" /><span>{ps.length ? <Hit text={ps.map(p => needle && p.city.toLowerCase().includes(needle) ? `${p.name} (${p.city})` : p.name).join(', ')} q={q} /> : 'No plants yet'}</span></div>
                <div className="app-item-acts">{c.phone && <a className="btn btn-outline-primary" href={`tel:${c.phone}`}><i className="bi bi-telephone" /> Call</a>}<a className="btn btn-outline-primary" href={`mailto:${c.email}`}><i className="bi bi-envelope" /> Email</a>{blockButton(c, 'btn')}</div>
              </div>
              <i className="bi bi-chevron-right app-item-go" />
            </li>
          ))}
          {!rows.length && <li className="empty-state"><i className="bi bi-search" />No clients match.</li>}
        </ul>
        <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
          <thead><tr><th>Company</th><th>Contact</th><th>Plants</th><th>Requests</th><th>Last request</th><th>Avg rating</th><th>Contract</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>{rows.map(({ c, rs, open, ps, last, emergency, rated, ct }) => (
            <tr key={c.id} className={`req-row ${emergency ? 'urg-row-Emergency' : open.length ? 'cl-row-open' : 'cl-row-idle'}`}>
              <td><ClientCell name={c.name} photo={clientPhoto(c)} sub={[c.industry, c.city].filter(Boolean).join(' · ') || 'Industry not given'} icon="bi-briefcase" q={q} /><div className="client-sub"><i className="bi bi-box-arrow-in-right" />{c.openedAt ? `Opened the app ${ago(c.openedAt)}` : 'Has not opened the app yet'}</div>{c.blockedAt && <div className="mt-1">{blockedChip(c.blockedAt)}</div>}</td>
              <td>
                <div className="client-name"><Hit text={c.contactName} q={q} /></div>
                <div className="client-sub">{c.contactRole}</div>
                <div className="cl-links"><a href={`mailto:${c.email}`} title={c.email}><i className="bi bi-envelope" /><span><Hit text={c.email} q={q} /></span></a>{c.phone && <a href={`tel:${c.phone}`}><i className="bi bi-telephone" />{c.phone}</a>}</div>
              </td>
              <td><div className="plant-chips">{ps.map(p => <span key={p.id} className="plant-chip" title={p.address ?? p.city}><i className="bi bi-buildings" /><span><Hit text={needle && p.city.toLowerCase().includes(needle) ? `${p.name} (${p.city})` : p.name} q={q} /></span></span>)}</div></td>
              <td>
                <div className="cl-count"><b>{open.length}</b> open{emergency && <span className="urg urg-Emergency ms-2"><i className="bi bi-exclamation-octagon-fill me-1" />SOS</span>}</div>
                <div className="client-sub">{rs.length} in total</div>
              </td>
              <td>{last ? <><div className="received-date">{fmtDate(last)}</div><div className="client-sub">{ago(last)}</div></> : <span className="text-muted small">—</span>}</td>
              <td>{rated.length ? <div className="cl-rating"><Stars value={avg(rated)} /><span>{avg(rated).toFixed(1)}</span><div className="client-sub">{rated.length} rated {rated.length === 1 ? 'job' : 'jobs'}</div></div> : <span className="text-muted small">Not rated yet</span>}</td>
              <td>{ct.length ? <Chip cls="good" icon="bi-shield-check">{ct.length} AMC</Chip> : <Chip icon="bi-dash-circle">None</Chip>}</td>
              <td className="cl-acts"><Link href={`/admin/requests?client=${encodeURIComponent(c.id)}`} className="btn btn-sm btn-outline-primary text-nowrap">Requests <i className="bi bi-arrow-right" /></Link>{blockButton(c, 'btn btn-sm mt-1 text-nowrap')}</td>
            </tr>
          ))}
          {!rows.length && <EmptyRow cols={8} text="No clients match." />}
          </tbody>
        </table></div>
      </>)}
      {empty && <div className="add-wide d-lg-none px-3 pb-3"><AddClient /></div>}
    </div>
  );
}
