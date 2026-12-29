import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { ROLE_LABEL, ago, avatarColor, fmtDate, initials } from '@/lib/format';
import { getChatBlocks } from '@/lib/queries';
import { Chip, ClientCell, EmptyRow } from '@/components/ui';
import { ChatBlockButton } from '@/components/chat';

export const metadata = { title: 'Blocked messages' };

const NONE = 'Nobody is blocked in a chat. You can block someone in the Messages card of a request.';

export default async function BlockedMessages() {
  await requireAdmin();
  const rows = await getChatBlocks();
  const chip = (role: 'client' | 'employee') => <Chip cls={role === 'client' ? 'info' : 'warn'} icon={role === 'client' ? 'bi-buildings' : 'bi-person-gear'}>{ROLE_LABEL[role]}</Chip>;
  return (
    <div className="card">
      <div className="card-header"><span className="small fw-normal text-muted">These people cannot write or see new messages in the chat of the request shown.</span></div>
      <ul className="app-items d-lg-none">
        {rows.map(b => (
          <li key={`${b.requestId} ${b.person}`} className="app-item">
            <span className="client-tile" style={{ ['--c' as string]: avatarColor(b.name) }}>{initials(b.name)}</span>
            <div className="app-item-main">
              <Link href={`/admin/requests/${b.requestId}#messages`} className="app-item-title">{b.name}</Link>
              <div className="app-item-sub">{b.sub}</div>
              <div className="app-item-tags">{chip(b.role)}<Chip cls="bad" icon="bi-slash-circle">Blocked {fmtDate(b.at)}</Chip></div>
              <div className="app-item-line"><i className="bi bi-chat-dots" /><span>{b.code} · {b.title}</span></div>
              <div className="app-item-acts"><ChatBlockButton requestId={b.requestId} person={b.person} name={b.name} blocked /></div>
            </div>
            <i className="bi bi-chevron-right app-item-go" />
          </li>
        ))}
        {!rows.length && <li className="empty-state"><i className="bi bi-chat-dots" />{NONE}</li>}
      </ul>
      <div className="table-responsive d-none d-lg-block"><table className="table table-clean mb-0 align-middle">
        <thead><tr><th>Person</th><th>Type</th><th>Chat</th><th>Blocked</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
        <tbody>{rows.map(b => (
          <tr key={`${b.requestId} ${b.person}`}>
            <td><ClientCell name={b.name} sub={b.sub} icon={b.role === 'client' ? 'bi-buildings' : 'bi-tools'} /></td>
            <td>{chip(b.role)}</td>
            <td><Link href={`/admin/requests/${b.requestId}#messages`} className="client-name">{b.code} · {b.title}</Link><div className="client-sub">{b.company}</div></td>
            <td><div className="received-date">{fmtDate(b.at)}</div><div className="client-sub">{ago(b.at)}</div></td>
            <td className="text-end"><ChatBlockButton requestId={b.requestId} person={b.person} name={b.name} blocked /></td>
          </tr>
        ))}
        {!rows.length && <EmptyRow cols={5} icon="bi-chat-dots" text={NONE} />}
        </tbody>
      </table></div>
    </div>
  );
}
