import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { desc, isNotNull } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { ago, clientPhoto, fmtDate } from '@/lib/format';
import { ClientCell, ClientTile, EmptyRow } from '@/components/ui';
import { blockButton, blockedChip } from '@/components/blocking';

export const metadata = { title: 'Blocked accounts' };

const NONE = 'No blocked accounts. You can block a client on the Clients page.';

export default async function BlockedAccounts() {
  await requireAdmin();
  const rows = await db.select().from(s.clients).where(isNotNull(s.clients.blockedAt)).orderBy(desc(s.clients.blockedAt));
  return (
    <div className="card">
      <div className="card-header"><span className="small fw-normal text-muted">These clients cannot sign in. Their requests and history are kept.</span></div>
      <ul className="app-items d-lg-none">
        {rows.map(c => (
          <li key={c.id} className="app-item">
            <ClientTile name={c.name} photo={clientPhoto(c)} />
            <div className="app-item-main">
              <Link href={`/admin/requests?client=${encodeURIComponent(c.id)}`} className="app-item-title">{c.name}</Link>
              <div className="app-item-sub">{c.contactName}{c.contactRole && `, ${c.contactRole}`}</div>
              <div className="app-item-tags">{blockedChip(c.blockedAt!)}</div>
              <div className="app-item-acts">{c.phone && <a className="btn btn-outline-primary" href={`tel:${c.phone}`}><i className="bi bi-telephone" /> Call</a>}<a className="btn btn-outline-primary" href={`mailto:${c.email}`}><i className="bi bi-envelope" /> Email</a>{blockButton(c, 'btn')}</div>
            </div>
            <i className="bi bi-chevron-right app-item-go" />
          </li>
        ))}
        {!rows.length && <li className="empty-state"><i className="bi bi-person-check" />{NONE}</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th>Company</th><th>Contact</th><th>Email and phone</th><th>Blocked</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>{rows.map(c => (
          <tr key={c.id}>
            <td><ClientCell name={c.name} photo={clientPhoto(c)} sub={c.industry || 'Industry not given'} icon="bi-briefcase" /></td>
            <td><div className="client-name">{c.contactName}</div><div className="client-sub">{c.contactRole}</div></td>
            <td><div className="cl-links"><a href={`mailto:${c.email}`} title={c.email}><i className="bi bi-envelope" /><span>{c.email}</span></a>{c.phone && <a href={`tel:${c.phone}`}><i className="bi bi-telephone" />{c.phone}</a>}</div></td>
            <td><div className="received-date">{fmtDate(c.blockedAt!)}</div><div className="client-sub">{ago(c.blockedAt!)}</div></td>
            <td className="text-end">{blockButton(c, 'btn btn-sm text-nowrap')}</td>
          </tr>
        ))}
        {!rows.length && <EmptyRow cols={5} icon="bi-person-check" text={NONE} />}
        </tbody>
      </table></div>
    </div>
  );
}
