import { eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { daysUntil, fmtDate } from '@/lib/format';
import { getLiveService } from '@/lib/queries';
import { Chip } from '@/components/ui';
import { ModalForm } from '@/components/interactive';
import { RequestFields } from '@/components/request-fields';
import { ServiceLogo } from '@/components/service-logos';

export const metadata = { title: 'Maintenance contracts' };

export default async function Contracts() {
  const c = await requireClient();
  const amc = await getLiveService('maint-amc');
  const list = (await db.select().from(s.contracts).where(eq(s.contracts.clientId, c.id))).sort((a, b) => +a.nextVisit - +b.nextVisit);
  const next = list.find(k => +k.endsAt > Date.now());
  const quote = (cls: string) => (
    <ModalForm trigger={<><i className="bi bi-file-earmark-text" /> Ask for an AMC quote</>} triggerClass={cls} title="Ask for an AMC quote" action={createRequest} submitLabel="Send request" redirectTo="/client/requests/:id">
      <RequestFields amc plants={c.plants} service={amc} custom={!amc} defaultTitle="Annual maintenance contract (AMC) quote" />
    </ModalForm>
  );

  return (
    <>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-shield-check" />Maintenance contracts</div>
          <h3>{list.length ? `${list.length} active ${list.length === 1 ? 'contract' : 'contracts'}` : 'No contracts yet'}</h3>
          <p>{next ? `Next visit ${fmtDate(next.nextVisit)} at ${c.plants.find(p => p.id === next.plantId)?.name ?? 'your plant'} · in ${daysUntil(next.nextVisit)} days` : 'Scheduled visits, priority response and one fixed yearly price'}</p>
        </div>
        <div className="client-hero-actions">{quote('btn btn-hero')}</div>
      </div>

      <div className="row g-3">
        {list.map(k => {
          const plant = c.plants.find(p => p.id === k.plantId);
          const left = daysUntil(k.endsAt), inDays = daysUntil(k.nextVisit);
          const term = Math.min(100, Math.max(0, ((Date.now() - +k.startsAt) / (+k.endsAt - +k.startsAt)) * 100));
          const state = left < 0 ? ['bad', 'Expired', 'bi-x-circle'] : left <= 60 ? ['warn', `Ends in ${left} d`, 'bi-hourglass-split'] : ['good', 'Active', 'bi-check-circle'];
          return (
            <div className="col-xl-6" key={k.id}><div className="card h-100 amc-card">
              <div className="amc-head">
                <ServiceLogo serviceId="maint-amc" categoryId="maint" color="#10b981" size={48} className="req-logo" />
                <div className="min-w-0 flex-grow-1">
                  <div className="client-sub">{k.id.toUpperCase()}</div>
                  <h5 className="amc-title">{k.title}</h5>
                  {plant && <span className="plant-chip"><i className="bi bi-buildings" />{plant.name} · {plant.city}</span>}
                </div>
                <Chip cls={state[0]} icon={state[2]}>{state[1]}</Chip>
              </div>
              <div className="card-body">
                <div className="amc-next">
                  <div className="visit-date"><b>{k.nextVisit.getDate()}</b><span>{k.nextVisit.toLocaleString('en', { month: 'short' })}</span></div>
                  <div className="min-w-0">
                    <div className="client-name">Next visit · visit {Math.min(k.visitsDone + 1, k.visitsTotal)} of {k.visitsTotal}</div>
                    <div className="client-sub">{fmtDate(k.nextVisit)} · {inDays > 0 ? `in ${inDays} days` : inDays === 0 ? 'today' : 'being scheduled'}</div>
                    <div className="client-sub"><i className="bi bi-people" />Team assigned 3 days before</div>
                  </div>
                  <span className={`amc-count ${inDays <= 7 ? 'soon' : ''}`}>{Math.max(0, inDays)}<small>days</small></span>
                </div>

                <div className="amc-section-top"><span>Visits</span><b>{k.visitsDone} of {k.visitsTotal} done</b></div>
                <div className="amc-visits" role="img" aria-label={`${k.visitsDone} of ${k.visitsTotal} visits done`}>
                  {Array.from({ length: k.visitsTotal }, (_, i) => (
                    <span key={i} className={i < k.visitsDone ? 'done' : i === k.visitsDone ? 'next' : ''} title={i < k.visitsDone ? `Visit ${i + 1} done` : i === k.visitsDone ? `Visit ${i + 1} · ${fmtDate(k.nextVisit)}` : `Visit ${i + 1}`}>
                      {i < k.visitsDone ? <i className="bi bi-check-lg" /> : i + 1}
                    </span>
                  ))}
                </div>

                <div className="amc-section-top mt-3"><span>Contract term</span><b>{left >= 0 ? `${left} days left` : 'Ended'}</b></div>
                <div className="rp-bar"><span style={{ width: `${term}%` }} /></div>
                <div className="amc-dates"><span>{fmtDate(k.startsAt)}</span><span>{fmtDate(k.endsAt)}</span></div>
              </div>
            </div></div>
          );
        })}

        {!list.length && (
          <div className="col-12"><div className="card"><div className="empty-state py-5"><i className="bi bi-shield-check" />No maintenance contracts yet. Ask us about an AMC to keep your machines running.</div></div></div>
        )}

        <div className="col-12"><div className="card amc-cta"><div className="card-body">
          <div className="amc-cta-text">
            <h6><span className="d-lg-none">Want fewer equipment shutdowns?</span><span className="d-none d-lg-inline">Want fewer breakdowns?</span></h6>
            <p>An annual maintenance contract keeps your machines running with planned care.</p>
            <ul>
              <li><i className="bi bi-calendar2-check" />Scheduled visits</li>
              <li><i className="bi bi-lightning-charge" />Priority response</li>
              <li><i className="bi bi-cash-coin" />One fixed price</li>
              <li><i className="bi bi-clipboard2-pulse" />Service report after each visit</li>
            </ul>
          </div>
          {quote('btn btn-primary')}
        </div></div></div>
      </div>
    </>
  );
}
