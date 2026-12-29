import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { createRequest } from '@/actions/portal';
import { db, schema as s } from '@/db';
import { requireClient } from '@/lib/auth';
import { isDraftId } from '@/lib/draft-steps';
import { getClientCatalog } from '@/lib/queries';
import { fmtDT } from '@/lib/format';
import { DeleteDraft } from '@/components/drafts';
import { ModalForm } from '@/components/interactive';
import { RequestFields } from '@/components/request-fields';
import { Breakdown, Card } from '@/components/ui';

export const metadata = { title: 'Finish your request' };

/** Where a reminder leads: the unfinished request opens by itself, filled in as it was left. */
export default async function Resume({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await requireClient();
  const [x] = isDraftId(id) ? await db.select().from(s.drafts).where(and(eq(s.drafts.id, id), eq(s.drafts.clientId, c.id))) : [];
  if (!x || x.submittedAt) return (
    <Card title={x ? 'This request was sent' : 'Nothing to finish here'}><p>{x ? 'You already sent this request, so there is nothing left to do.' : 'This unfinished request no longer exists.'}</p>
      <Link className="btn btn-primary" href={x?.requestId ? `/client/requests/${x.requestId}` : '/client/services'}>{x ? 'Open the request' : 'Request a service'}</Link></Card>
  );
  const sos = x.kind.endsWith(':sos'), base = x.kind.replace(/:sos$/, ''), custom = base.startsWith('custom');
  const catalog = await getClientCatalog(), service = catalog.flatMap(k => k.services).find(v => v.id === base);
  return (
    <Card title="Finish your request">
      <p className="mb-1"><b><Breakdown text={x.title} /></b></p>
      <p className="text-muted">{custom || service ? `Saved ${fmtDT(x.updatedAt)}. It is not sent to us yet.` : 'We no longer offer this service, so this request cannot be sent.'}</p>
      <div className="d-flex flex-wrap gap-2">
        {(custom || service) && (
          <ModalForm autoOpen trigger="Continue" title="Finish your request" action={createRequest} submitLabel={sos ? 'Send emergency request' : 'Submit request'} submitClass={sos ? 'btn-danger' : 'btn-primary'} redirectTo="/client/requests/:id">
            <RequestFields plants={c.plants.map(p => ({ id: p.id, name: p.name }))} service={service} custom={custom} amc={base === 'custom-amc' || undefined} urgency={sos ? 'Emergency' : undefined} categories={base === 'custom' && !sos ? catalog.map(k => ({ id: k.id, name: k.name })) : undefined} />
          </ModalForm>
        )}
        <DeleteDraft id={x.id} />
      </div>
    </Card>
  );
}
