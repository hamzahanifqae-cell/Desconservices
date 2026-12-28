import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { asc } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { getEmployees, getRequests } from '@/lib/queries';
import { SLA_HOURS, STATUS, STATUS_COLOR, avg, photoUrl, responseHours } from '@/lib/format';
import { Avatar, Card, RadialGauge, Stars } from '@/components/ui';
import { BarChart, DoughnutChart } from '@/components/charts';
import { PrintButton } from '@/components/interactive';
import { ServiceLogo } from '@/components/service-logos';

export const metadata = { title: 'Reports' };

const fmtH = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`);

export default async function Reports() {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const [R, E, clients] = await Promise.all([getRequests(), getEmployees(), db.select().from(s.clients).orderBy(asc(s.clients.name))]);
  const resp = R.map(responseHours).filter((x): x is number => x !== null);
  const withSla = R.filter(r => r.assignedAt);
  const met = withSla.filter(r => (responseHours(r) ?? 0) <= SLA_HOURS[r.urgency]).length;
  const metPct = withSla.length ? Math.round((met / withSla.length) * 100) : 100;
  const rated = R.filter(r => r.rating).map(r => r.rating!);
  const top = E.filter(e => e.jobs > 0).sort((a, b) => b.rating - a.rating || b.jobs - a.jobs).slice(0, 6);
  const sts = Object.keys(STATUS).filter(st => R.some(r => r.status === st));
  const byClient = clients.map(c => ({ name: c.name, n: R.filter(r => r.clientId === c.id).length })).filter(c => c.n).sort((a, b) => b.n - a.n);

  // requests per trade
  const tradeMap = new Map<string, { id: string; name: string; color: string; n: number }>();
  for (const r of R) if (r.category) { const t = tradeMap.get(r.category.id) ?? { id: r.category.id, name: r.category.name, color: r.category.color, n: 0 }; t.n++; tradeMap.set(t.id, t); }
  const trades = [...tradeMap.values()].sort((a, b) => b.n - a.n);
  const maxTrade = Math.max(1, ...trades.map(t => t.n));

  // response time by urgency
  const byUrg = Object.entries(SLA_HOURS).map(([u, target]) => {
    const g = withSla.filter(r => r.urgency === u), hs = g.map(r => responseHours(r)!).filter(h => h !== null);
    const ok = hs.filter(h => h <= target).length;
    return { u, target, n: g.length, avgH: hs.length ? avg(hs) : null, pct: hs.length ? Math.round((ok / hs.length) * 100) : null };
  });

  return (
    <>
      <div className="client-hero mb-4">
        <div className="client-hero-text">
          <div className="client-hero-date"><i className="bi bi-bar-chart-line" />Performance report · {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <h3>{R.length} requests from {byClient.length} clients</h3>
          <p>Average response {resp.length ? fmtH(avg(resp)) : '—'} · {metPct}% assigned within the time limit · {rated.length ? `${avg(rated).toFixed(1)}★ average rating` : 'no ratings yet'}</p>
        </div>
        <div className="client-hero-actions no-print"><PrintButton><i className="bi bi-printer" /> Print / save PDF</PrintButton></div>
      </div>

      <div className="row g-3">
        <div className="col-xl-4"><Card className="h-100" title="Response target" right={<span className="small text-muted">{met} of {withSla.length} in time</span>}>
          <RadialGauge value={metPct} label="Target met" />
          <ul className="rp-urg">{byUrg.map(x => (
            <li key={x.u}>
              <span className={`urg urg-${x.u}`}>{x.u}</span>
              <div className="flex-grow-1 min-w-0">
                <div className="rp-urg-top"><span>avg <b>{x.avgH === null ? '—' : fmtH(x.avgH)}</b> · limit {x.target} h</span><span>{x.pct === null ? 'No data' : `${x.pct}%`}</span></div>
                <div className="sla-bar"><span style={{ width: `${x.pct ?? 0}%`, background: x.pct === null ? '#d6d4dc' : x.pct >= 90 ? '#28c76f' : x.pct >= 70 ? '#ff9f43' : '#ff4c51' }} /></div>
              </div>
            </li>
          ))}</ul>
        </Card></div>
        <div className="col-xl-8"><Card className="h-100" title="Requests by client" right={<Link href="/admin/clients" className="small fw-medium">Clients <i className="bi bi-arrow-right" /></Link>}>
          <BarChart horizontal labels={byClient.map(c => c.name)} data={byClient.map(c => c.n)} colors="var(--primary)" height={300} />
        </Card></div>

        <div className="col-xl-7"><Card className="h-100" title="Requests by trade" right={<span className="small text-muted">{trades.length} trades</span>}>
          <ul className="rp-trades">{trades.map(t => (
            <li key={t.id}>
              <ServiceLogo categoryId={t.id} color={t.color} size={36} variant="image" className="req-logo" />
              <div className="flex-grow-1 min-w-0">
                <div className="rp-urg-top"><span className="ta-name">{t.name}</span><span><b>{t.n}</b> · {Math.round((t.n / R.length) * 100)}%</span></div>
                <div className="rp-bar"><span style={{ width: `${(t.n / maxTrade) * 100}%` }} /></div>
              </div>
            </li>
          ))}</ul>
        </Card></div>
        <div className="col-xl-5"><Card className="h-100" title="Requests by status">
          <DoughnutChart legend="bottom" labels={sts.map(st => STATUS[st])} data={sts.map(st => R.filter(r => r.status === st).length)} colors={sts.map(st => STATUS_COLOR[st])} height={300} />
        </Card></div>

        <div className="col-12"><Card body={false} title="Top-rated employees" right={<Link href="/admin/workforce" className="small fw-medium">Workforce <i className="bi bi-arrow-right" /></Link>}>
          <ul className="app-items d-lg-none">{top.map((e, i) => (
            <li key={e.id} className="app-item"><span className={`rp-rank rp-rank-${i + 1}`}>{i + 1}</span><Avatar name={e.name} photo={photoUrl(e)} />
              <div className="app-item-main"><b className="app-item-title">{e.name}</b><div className="app-item-sub">{e.trade} · {e.city}</div><div className="app-item-tags"><span className="app-item-note"><i className="bi bi-star-fill" /> {e.rating.toFixed(1)} · {e.jobs} jobs</span></div></div></li>
          ))}</ul>
          <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle"><thead><tr><th style={{ width: 70 }}>Rank</th><th>Employee</th><th>Trade</th><th>City</th><th>Rating</th><th>Jobs done</th></tr></thead>
            <tbody>{top.map((e, i) => (
              <tr key={e.id} className="req-row">
                <td><span className={`rp-rank rp-rank-${i + 1}`}>{i < 3 ? <i className="bi bi-trophy-fill" /> : null}{i + 1}</span></td>
                <td><div className="d-flex align-items-center gap-2"><Avatar name={e.name} photo={photoUrl(e)} size="sm" /><div><div className="client-name">{e.name}</div><div className="client-sub">{e.id.toUpperCase()}</div></div></div></td>
                <td><div className="d-flex align-items-center gap-2">{e.skills[0] && <ServiceLogo categoryId={e.skills[0]} color="var(--primary)" size={32} variant="image" className="req-logo" />}<span className="client-name">{e.trade}</span></div></td>
                <td><span className="client-sub"><i className="bi bi-geo-alt" />{e.city}</span></td>
                <td><div className="cl-rating"><Stars value={e.rating} /><span>{e.rating.toFixed(1)}</span></div></td>
                <td><span className="cl-count"><b>{e.jobs}</b></span></td>
              </tr>
            ))}</tbody></table></div>
        </Card></div>
      </div>
    </>
  );
}
