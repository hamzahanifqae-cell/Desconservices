import { addEmployee } from '@/actions/portal';
import { getCatalog, getEmployees } from '@/lib/queries';
import { CITIES, TRADES, certState, daysUntil, photoUrl } from '@/lib/format';
import { Avatar, Opt, Req } from '@/components/ui';
import { ServiceLogo } from '@/components/service-logos';
import { ModalForm } from '@/components/interactive';
import { GmailInput, NameInput, PhoneInput } from '@/components/fields';
import { PhotoField } from '@/components/photo';
import { WorkforceTable } from '@/components/forms';
import { Select } from '@/components/select';

export const metadata = { title: 'Workforce' };

export default async function Workforce() {
  const [E, catalog] = await Promise.all([getEmployees(), getCatalog()]);
  const trades = [...new Set(E.map(e => e.trade))].sort();
  const byTrade = trades.map(trade => {
    const g = E.filter(e => e.trade === trade);
    return { trade, cat: g[0]?.skills[0], total: g.length, free: g.filter(e => e.status === 'available').length, busy: g.filter(e => e.status === 'on_job').length, leave: g.filter(e => e.status === 'leave').length };
  }).sort((a, b) => a.free / a.total - b.free / b.total || a.trade.localeCompare(b.trade));
  // soonest-expiring certificate per person, worst first
  const alerts = E.filter(e => certState(e.certs).cls !== 'good').map(e => {
    const soonest = [...e.certs].sort((a, b) => +new Date(a.expiresAt) - +new Date(b.expiresAt))[0];
    return { e, cert: soonest?.name ?? null, days: soonest ? daysUntil(soonest.expiresAt) : null };
  }).sort((a, b) => (a.days ?? -9999) - (b.days ?? -9999));
  return (
    <>
      <div className="row g-3 mb-3">
        <div className="col-xl-8"><div className="card h-100">
          <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>Who&rsquo;s free now, by trade</span>
            <span className="wf-key"><span><i style={{ background: 'var(--teal-fill)' }} />Available</span><span><i style={{ background: 'var(--warning-fill)' }} />On a job</span><span><i style={{ background: 'var(--danger-fill)' }} />On leave</span></span>
          </div>
          <div className="card-body"><div className="trade-avail">
            {!byTrade.length && <div className="text-muted small py-4 text-center" style={{ gridColumn: '1 / -1' }}><i className="bi bi-people me-1" />No engineers yet — use <b>Add employee</b> below.</div>}
            {byTrade.map(t => (
              <div key={t.trade} className="ta-row">
                {t.cat && <ServiceLogo categoryId={t.cat} size={36} color="var(--primary)" variant="image" className="req-logo" />}
                <div className="ta-main">
                <div className="ta-top"><span className="ta-name">{t.trade}</span><span className="ta-count"><b className={t.free ? 'text-success' : 'text-danger'}>{t.free}</b> of {t.total} free</span></div>
                <div className="ta-bar">
                  <div style={{ width: `${(t.free / t.total) * 100}%`, background: 'var(--teal-fill)' }} title={`${t.free} available`} />
                  <div style={{ width: `${(t.busy / t.total) * 100}%`, background: 'var(--warning-fill)' }} title={`${t.busy} on a job`} />
                  <div style={{ width: `${(t.leave / t.total) * 100}%`, background: 'var(--danger-fill)' }} title={`${t.leave} on leave`} />
                </div>
                </div>
              </div>
            ))}
          </div></div>
        </div></div>
        <div className="col-xl-4"><div className="card h-100">
          <div className="card-header d-flex justify-content-between align-items-center"><span>Certificate alerts <span className="badge bg-danger-subtle text-danger ms-1">{alerts.length}</span></span><span className="small text-muted">next 30 days</span></div>
          <div className="card-body p-0"><ul className="cert-alerts">
            {alerts.map(({ e, cert, days }) => (
              <li key={e.id} className={days === null || days > 0 ? 'ca-warn' : 'ca-bad'}>
                <Avatar name={e.name} photo={photoUrl(e)} size="sm" />
                <div className="min-w-0 flex-grow-1"><div className="fw-medium text-dark text-truncate">{e.name}</div><div className="small text-muted text-truncate">{cert ?? 'No certificate on file'} · {e.trade}</div></div>
                <span className={`chip ${days === null || days > 0 ? 'warn' : 'bad'}`}>{days === null ? 'Missing' : days < 0 ? `Expired ${-days}d ago` : days === 0 ? 'Expires today' : `In ${days}d`}</span>
              </li>
            ))}
            {!alerts.length && <li className="text-muted small justify-content-center py-4"><i className="bi bi-patch-check text-success" /> All certificates are valid.</li>}
          </ul></div>
        </div></div>
      </div>
      <div className="card"><WorkforceTable employees={E} categories={catalog.map(c => ({ id: c.id, name: c.name }))} actions={<>
        <ModalForm trigger={<><i className="bi bi-plus-lg" /> Add employee</>} triggerClass="btn btn-primary btn-sm" title="Add employee" action={addEmployee} submitLabel="Add employee">
          <div className="row g-3">
            <div className="col-12"><PhotoField /></div>
            <div className="col-sm-6"><label className="form-label">Full name<Req /></label><NameInput name="name" required placeholder="Letters only" /></div>
            <div className="col-sm-6"><label className="form-label">Email (used to sign in)<Req /></label><GmailInput name="email" required /></div>
            <div className="col-sm-6"><label className="form-label">Password<Req /></label><input className="form-control" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></div>
            <div className="col-sm-6"><label className="form-label">Confirm password<Req /></label><input className="form-control" name="passwordConfirm" type="password" required minLength={8} autoComplete="new-password" placeholder="Type it again" /></div>
            <div className="col-12"><div className="form-text mt-0"><i className="bi bi-info-circle me-1" />Give the engineer this email and password yourself — they sign in at <b>/employee/login</b>. You can set a new one later from their card.</div></div>
            <div className="col-sm-6"><label className="form-label">Trade<Req /></label><Select name="trade" options={TRADES.map(t => ({ value: t, label: t }))} /></div>
            <div className="col-sm-6"><label className="form-label">Main skill<Req /></label><Select name="skill" options={catalog.map(c => ({ value: c.id, label: c.name, cat: c.id }))} /></div>
            <div className="col-sm-6"><label className="form-label">City<Req /></label><Select name="city" options={CITIES.map(c => ({ value: c, label: c, icon: 'bi-geo-alt' }))} /></div>
            <div className="col-sm-6"><label className="form-label">Phone<Opt /></label><PhoneInput name="phone" /></div>
            <div className="col-sm-6"><label className="form-label">Certificate<Opt /></label><input className="form-control" name="cert" placeholder="e.g. PEC Registration" /></div>
            <div className="col-sm-6"><label className="form-label">Valid until<Opt /></label><input type="date" className="form-control" name="certExp" /></div>
          </div>
        </ModalForm>
      </>} /></div>
    </>
  );
}
