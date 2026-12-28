/* The "Blocked" label and the Block / Unblock button for a client account. */
import { setClientBlocked } from '@/actions/portal';
import type { schema } from '@/db';
import { fmtDate } from '@/lib/format';
import { ActionButton } from './interactive';
import { Chip } from './ui';

export const blockedChip = (at: Date) => <Chip cls="bad" icon="bi-slash-circle">Blocked {fmtDate(at)}</Chip>;
export const blockButton = (c: typeof schema.clients.$inferSelect, className: string) => (
  <ActionButton action={setClientBlocked.bind(null, c.id, !c.blockedAt)} className={`${className} ${c.blockedAt ? 'btn-outline-success' : 'btn-outline-danger'}`}
    confirmText={c.blockedAt ? `Unblock ${c.name}? ${c.contactName} can sign in again and gets an email.` : `Block ${c.name}? ${c.contactName} is signed out, cannot sign in and gets an email. Requests and history stay.`}>
    {c.blockedAt ? <><i className="bi bi-unlock" /> Unblock</> : <><i className="bi bi-slash-circle" /> Block</>}
  </ActionButton>
);
