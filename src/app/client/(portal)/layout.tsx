import { and, count, eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { getNotifications } from '@/lib/queries';
import { PortalShell } from '@/components/shell';
import { ModalForm } from '@/components/interactive';
import { RequestFields } from '@/components/request-fields';

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const c = await requireClient();
  const [{ n }] = await db.select({ n: count() }).from(s.requests).where(and(eq(s.requests.clientId, c.id), eq(s.requests.status, 'completed')));
  const notes = await getNotifications(`client:${c.id}`);
  return (
    <PortalShell role="client" name={c.contactName} sub={`${c.contactRole}, ${c.name}`} notifications={notes}
      topExtra={<span className="d-none d-md-inline-block"><ModalForm trigger={<><i className="bi bi-exclamation-octagon" /> Emergency breakdown</>} triggerClass="btn btn-danger btn-sm"
        title={<span className="text-danger"><i className="bi bi-exclamation-octagon" /> Report a breakdown</span>} action={createRequest} submitLabel="Send emergency request" submitClass="btn-danger" redirectTo="/client/requests/:id">
        <RequestFields plants={c.plants} service={{ id: 'maint-breakdown', name: 'Breakdown (emergency) repair', catName: 'Plant Maintenance', catId: 'maint', icon: 'bi-tools', color: '#10b981' }} urgency="Emergency" />
      </ModalForm></span>}
      nav={[
        { href: '/client', label: 'Dashboard', icon: 'bi-grid-1x2' },
        { href: '/client/services', label: 'Request a service', icon: 'bi-plus-square' },
        { href: '/client/requests', label: 'My requests', icon: 'bi-card-checklist', badge: n, badgeClass: 'bg-warning text-dark' },
        { href: '/client/contracts', label: 'Maintenance contracts', icon: 'bi-calendar2-check' },
      ]}>
      {children}
    </PortalShell>
  );
}
