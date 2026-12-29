/* Two tabs of the admin's Clients page: how far clients got with their requests, and who has paid the most. */
import Link from 'next/link';
import { draftState } from '@/lib/draft-steps';
import { ago, clientPhoto, code, fmtDate, fmtDT, rupees } from '@/lib/format';
import type { ActivityRow, TopClient } from '@/lib/queries';
import { Chip, ClientCell, EmptyRow } from './ui';

const ICON = { good: 'bi-check2-circle', info: 'bi-pencil-square', warn: 'bi-hourglass-split' };
const State = ({ r }: { r: ActivityRow }) => { const s = draftState(r); return <Chip cls={s.cls} icon={ICON[s.cls]}>{s.text}</Chip>; };
const Journey = ({ r }: { r: ActivityRow }) => {
  const steps: [string, Date | null][] = [['Opened the app', r.openedAt], ['Started', r.startedAt], ['Form complete', r.completedAt], ['Sent', r.submittedAt]];
  return <ol className="act-steps">{steps.map(([l, at]) => <li key={l} className={at ? 'on' : ''}><b>{l}</b>{at ? fmtDT(at) : '—'}</li>)}</ol>;
};
const Reminded = ({ r }: { r: ActivityRow }) => (r.submittedAt || !r.reminders ? null : <div className="client-sub"><i className="bi bi-bell" />{r.reminders} {r.reminders === 1 ? 'reminder' : 'reminders'} sent</div>);
const none = 'No client has started a request yet.';

export function ClientActivity({ rows }: { rows: ActivityRow[] }) {
  return (<>
    <ul className="app-items d-lg-none">
      {rows.map(r => (
        <li key={r.id} className="app-item"><div className="app-item-main">
          <div className="app-item-title">{r.client}</div><div className="app-item-sub">{r.contact} · {r.title}</div>
          <div className="app-item-tags"><State r={r} /></div>
          <div className="app-item-line"><i className="bi bi-signpost" /><span>{r.lastStep} · {ago(r.updatedAt)}</span></div>
          <Reminded r={r} /><Journey r={r} />
          {(r.requestId || r.phone) && <div className="app-item-acts">{r.requestId ? <Link className="btn btn-outline-primary" href={`/admin/requests/${r.requestId}`}>Open {code(r.requestId)}</Link> : <a className="btn btn-outline-primary" href={`tel:${r.phone}`}><i className="bi bi-telephone" /> Call</a>}</div>}
        </div></li>
      ))}
      {!rows.length && <li className="empty-state"><i className="bi bi-activity" />{none}</li>}
    </ul>
    <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
      <thead><tr><th>Client</th><th>Request</th><th>Last step</th><th>Last activity</th><th>Status</th><th>Progress</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{rows.map(r => (
        <tr key={r.id}>
          <td><ClientCell name={r.client} photo={clientPhoto({ id: r.clientId, photo: r.photo })} sub={r.contact} icon="bi-person" /></td>
          <td className="fw-medium text-dark">{r.title}{r.kind.endsWith(':sos') && <div><span className="urg urg-Emergency">Emergency</span></div>}</td>
          <td>{r.lastStep}</td>
          <td><div className="received-date text-nowrap">{fmtDT(r.updatedAt)}</div><div className="client-sub">{ago(r.updatedAt)}</div></td>
          <td><State r={r} /><Reminded r={r} /></td>
          <td><Journey r={r} /></td>
          <td className="text-end">{r.requestId ? <Link className="btn btn-sm btn-outline-primary text-nowrap" href={`/admin/requests/${r.requestId}`}>Open {code(r.requestId)}</Link> : r.phone && <a className="btn btn-sm btn-outline-primary text-nowrap" href={`tel:${r.phone}`} title={r.phone}><i className="bi bi-telephone" /> Call</a>}</td>
        </tr>
      ))}{!rows.length && <EmptyRow cols={7} text={none} icon="bi-activity" />}</tbody>
    </table></div>
  </>);
}

export function TopClients({ rows }: { rows: TopClient[] }) {
  if (!rows.length) return <div className="empty-state py-5"><i className="bi bi-trophy" /><div className="fw-semibold text-dark">No payments yet</div><div className="small text-muted">Open a request and press “Record payment”. Clients are then ranked here by what they paid.</div></div>;
  return (
    <ol className="top-list">{rows.map((r, i) => (
      <li key={r.id}>
        <span className={`top-rank r${i + 1}`}>{i + 1}</span>
        <div className="top-who"><ClientCell name={r.name} photo={clientPhoto(r)} sub={`${r.payments} ${r.payments === 1 ? 'payment' : 'payments'} · last ${fmtDate(r.last)}`} icon="bi-cash-coin" /><div className="rp-bar"><span style={{ width: `${r.paid / rows[0].paid * 100}%` }} /></div></div>
        <b className="top-paid">{rupees(r.paid)}</b>
        <Link href={`/admin/requests?client=${encodeURIComponent(r.id)}`} className="btn btn-sm btn-outline-primary">Requests</Link>
      </li>
    ))}</ol>
  );
}
