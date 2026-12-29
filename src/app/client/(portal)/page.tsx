import Link from 'next/link';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { getBanner, getClientCatalog, getLiveService, getRequests } from '@/lib/queries';
import { OPEN, topDiscount, avg, code, fmtDT, quoteTotal, rupees, daysUntil, photoUrl, responseHours } from '@/lib/format';
import { Avatar, Breakdown, MiniProgress, StatusBadge, Urgency } from '@/components/ui';
import { ProfileProgress, profileSteps } from '@/components/profile-progress';
import { getDrafts } from '@/lib/drafts';
import { OfferBanner } from '@/components/banner';
import { ServiceLogo } from '@/components/service-logos';
import { ModalForm } from '@/components/interactive';
import { RequestFields } from '@/components/request-fields';

export const metadata = { title: 'Dashboard' };

export default async function ClientDashboard() {
  const c = await requireClient();
  const [mine, contracts, catalog, breakdown, drafts, banner] = await Promise.all([getRequests(eq(s.requests.clientId, c.id)), db.select().from(s.contracts).where(eq(s.contracts.clientId, c.id)), getClientCatalog(), getLiveService('maint-breakdown'), getDrafts(c.id), getBanner()]);
  const active = mine.filter(r => OPEN.includes(r.status));
  const awaiting = mine.filter(r => r.status === 'completed');
  const resp = mine.map(responseHours).filter((x): x is number => x !== null);
  const emergencyForm = (label: React.ReactNode, cls: string) => (
    <ModalForm trigger={label} triggerClass={cls} title={<span className="text-danger"><i className="bi bi-exclamation-octagon" /> <Breakdown text="Report a breakdown" /></span>} action={createRequest} submitLabel="Send emergency request" submitClass="btn-danger" redirectTo="/client/requests/:id">
      <RequestFields plants={c.plants} service={breakdown} custom={!breakdown} defaultTitle="Emergency breakdown" urgency="Emergency" />
    </ModalForm>
  );
  const quotes = active.length ? await db.select().from(s.quotations).where(and(eq(s.quotations.status, 'sent'), inArray(s.quotations.requestId, active.map(r => r.id)))).orderBy(asc(s.quotations.id)) : [];
  const closed = mine.filter(r => r.status === 'closed');
  const rated = closed.filter(r => r.rating);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const profile = profileSteps(c);
  return (
    <>
      {banner?.active && <OfferBanner title={banner.title} description={banner.description} upTo={banner.each}
        percent={banner.each ? topDiscount(catalog.flatMap(k => k.services).map(v => banner.discounts[v.id] ?? null)) : banner.percent} />}
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-calendar3" />{today}</div>
          <h3>{greet}, {c.contactName.split(' ')[0]}</h3>
          <p>{c.name} · {c.plants.length > 0 && `${c.plants.length} ${c.plants.length === 1 ? 'plant' : 'plants'} · `}{active.length ? `${active.length} ${active.length === 1 ? 'job' : 'jobs'} in progress` : 'no jobs in progress'}</p>
        </div>
        <div className="client-hero-actions">
          <ModalForm trigger={<><i className="bi bi-chat-square-text" /> Describe a custom need</>} triggerClass="btn btn-hero-ghost d-none d-lg-inline-flex" title="Describe a custom need" action={createRequest} submitLabel="Submit request" redirectTo="/client/requests/:id">
            <RequestFields plants={c.plants} custom categories={catalog.map(k => ({ id: k.id, name: k.name }))} />
          </ModalForm>
          <Link href="/client/services" className="btn btn-hero"><i className="bi bi-plus-lg" /> Request a service</Link>
        </div>
      </div>

      {drafts.map(x => (
        <div key={x.id} className="signoff-strip mb-4"><span className="signoff-ic"><i className="bi bi-pencil-square" /></span>
          <div className="flex-grow-1"><b>Not sent yet: <Breakdown text={x.title} /></b><div className="small">We kept what you entered on {fmtDT(x.updatedAt)}.</div></div>
          <Link href={`/client/resume/${x.id}`} className="btn btn-sm btn-warning">Continue</Link></div>
      ))}
      {quotes.map(q => (
        <div key={q.id} className="signoff-strip mb-4"><span className="signoff-ic"><i className="bi bi-receipt" /></span>
          <div className="flex-grow-1"><b>Quotation for {code(q.requestId)}: {rupees(quoteTotal(q))}</b><div className="small">Please accept or decline it.</div></div>
          <Link href={`/client/requests/${q.requestId}#quotation`} className="btn btn-sm btn-warning">See quotation</Link></div>
      ))}
      {profile.next && (
        <Link href="/client/profile" className="card pf-done pf-dash mb-4" title={profile.next[1]}><ProfileProgress p={profile} /><span className="btn btn-sm btn-primary">Continue</span></Link>
      )}
      <div className="emergency-strip mb-4">
        <span className="emergency-ic"><i className="bi bi-exclamation-octagon-fill" /></span>
        <div className="flex-grow-1"><b>Machine down? Get an engineer fast.</b><div>Emergency requests are assigned within 24 hours, day or night.</div></div>
        {emergencyForm(<><i className="bi bi-lightning-charge-fill" /> Equipment Shutdown</>, 'btn btn-danger')}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-xl-8"><div className="card h-100">
          <div className="card-header d-flex justify-content-between align-items-center"><span>Active jobs <span className="badge bg-primary-subtle text-primary ms-1">{active.length}</span></span><Link href="/client/requests" className="small fw-medium">View all <i className="bi bi-arrow-right" /></Link></div>
          <div className="card-body">
            {awaiting.map(r => (
              <div key={r.id} className="signoff-strip"><span className="signoff-ic"><i className="bi bi-pen-fill" /></span>
                <div className="flex-grow-1"><b>{r.code} · <Breakdown text={r.title} /></b> is done.<div className="small">Please confirm the work and rate the engineer.</div></div>
                <Link href={`/client/requests/${r.id}`} className="btn btn-sm btn-warning">Review &amp; sign</Link></div>
            ))}
            {active.length ? active.map(r => (
              <Link key={r.id} href={`/client/requests/${r.id}`} className="job-row">
                <ServiceLogo serviceId={r.serviceId} categoryId={r.category?.id} color={r.category?.color ?? 'var(--primary)'} size={40} className="req-logo" />
                <div className="job-main">
                  <div className="job-top"><b><Breakdown text={r.title} /></b><span className="job-code">{r.code}</span><Urgency u={r.urgency} /></div>
                  <div className="job-meta"><span><i className="bi bi-building" />{r.plant.name}</span><span className="sep">•</span>
                    {r.team.length ? <span className="job-team">{r.team.map(t => <span key={t.id} title={t.name}><Avatar name={t.name} photo={photoUrl(t)} size="sm" /></span>)}<span className="ms-1">{r.team.map(t => t.name).join(', ')}</span></span> : <span className="text-warning-emphasis"><i className="bi bi-search" />Finding the right expert</span>}</div>
                  <div className="mt-2"><MiniProgress r={r} /></div>
                </div>
                <div className="job-side"><StatusBadge status={r.status} /><i className="bi bi-chevron-right job-go" /></div>
              </Link>)) : (
              <div className="empty-state"><i className="bi bi-clipboard-check" /><div className="fw-semibold text-dark">No active jobs right now</div><div className="small text-muted mb-3">Request a service and we will match a certified engineer.</div><Link href="/client/services" className="btn btn-sm btn-primary">Request a service</Link></div>
            )}
          </div>
        </div></div>

        <div className="col-xl-4 d-flex flex-column gap-3">
          <div className="card"><div className="card-header d-flex justify-content-between align-items-center"><span>Upcoming contract visits</span><Link href="/client/contracts" className="small fw-medium">All <i className="bi bi-arrow-right" /></Link></div>
            <div className="card-body">
              {contracts.map(k => (
                <div key={k.id} className="visit">
                  <div className="visit-date"><b>{k.nextVisit.getDate()}</b><span>{k.nextVisit.toLocaleString('en', { month: 'short' })}</span></div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="fw-semibold text-dark text-truncate">{k.title}</div>
                    <div className="small text-muted">Visit {k.visitsDone + 1} of {k.visitsTotal} · in {daysUntil(k.nextVisit)} days</div>
                    <div className="wf-bar"><div style={{ width: `${k.visitsDone / k.visitsTotal * 100}%`, background: 'var(--primary)' }} /></div>
                  </div>
                </div>
              ))}{!contracts.length && <div className="text-muted small">No contracts yet.</div>}
            </div></div>
          <div className="card flex-grow-1"><div className="card-header">Your plants</div>
            <div className="card-body">
              {c.plants.map(p => { const n = mine.filter(r => r.plantId === p.id && OPEN.includes(r.status)).length; return (
                <div key={p.id} className="plant-row"><span className="plant-ic"><i className="bi bi-buildings" /></span>
                  <div className="flex-grow-1 min-w-0"><div className="fw-medium text-dark text-truncate">{p.name}</div><div className="small text-muted"><i className="bi bi-geo-alt me-1" />{p.city}</div></div>
                  <span className={`plant-open ${n ? 'on' : ''}`}>{n} open</span></div>
              ); })}
              {!c.plants.length && <div className="text-muted small">No sites yet. You can add one in <Link href="/client/profile">My profile</Link>, or with your first request.</div>}
            </div></div>
        </div>
      </div>
    </>
  );
}
