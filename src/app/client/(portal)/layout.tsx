import { and, count, eq } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { clientPhoto, viewerOf } from '@/lib/format';
import Link from 'next/link';
import { getChats, getClientCatalog, getLiveService, getNotifications } from '@/lib/queries';
import { PortalShell } from '@/components/shell';
import { ModalForm } from '@/components/interactive';
import { Breakdown } from '@/components/ui';
import { getDrafts } from '@/lib/drafts';
import { DraftsProvider } from '@/components/drafts';
import { HomeCity } from '@/components/select';
import { RequestFields } from '@/components/request-fields';

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const c = await requireClient();
  const [{ n }] = await db.select({ n: count() }).from(s.requests).where(and(eq(s.requests.clientId, c.id), eq(s.requests.status, 'completed')));
  const [breakdown, catalog, notes, chats, drafts] = await Promise.all([getLiveService('maint-breakdown'), getClientCatalog(), getNotifications(`client:${c.id}`), getChats(viewerOf('client', { id: c.id, name: c.contactName })), getDrafts(c.id)]);
  const option = (icon: string, cls: string, title: string, text: string) => <><span className={`app-quick-ic ${cls}`}><i className={`bi ${icon}`} /></span><span><b>{title}</b><small>{text}</small></span><i className="bi bi-chevron-right" /></>;
  const breakdownForm = (trigger: React.ReactNode, cls: string) => (
    <ModalForm trigger={trigger} triggerClass={cls} title={<span className="text-danger"><i className="bi bi-exclamation-octagon" /> <Breakdown text="Report a breakdown" /></span>} action={createRequest} submitLabel="Send emergency request" submitClass="btn-danger" redirectTo="/client/requests/:id">
      <RequestFields plants={c.plants} service={breakdown} custom={!breakdown} defaultTitle="Emergency breakdown" urgency="Emergency" />
    </ModalForm>
  );
  return (
    <HomeCity value={c.city}><DraftsProvider value={drafts}><PortalShell role="client" name={c.contactName} photo={clientPhoto(c)} sub={[c.contactRole, c.name !== c.contactName && c.name].filter(Boolean).join(', ') || c.email} notifications={notes} chats={chats}
      topExtra={<span className="d-none d-md-inline-block">{breakdownForm(<><i className="bi bi-exclamation-octagon" /> <Breakdown text="Emergency breakdown" /></>, 'btn btn-danger btn-sm')}</span>}
      quick={<>
        <Link href="/client/services" className="app-quick-row">{option('bi-grid', 'blue', 'Request a service', 'Choose from our service list')}</Link>
        {breakdownForm(option('bi-exclamation-octagon-fill', 'red', 'Equipment Shutdown', 'Emergency help, assigned within 24 hours'), 'app-quick-row')}
        <ModalForm trigger={option('bi-chat-square-text', 'purple', 'Something else', 'Describe the job in your own words')} triggerClass="app-quick-row" title="Describe a custom need" action={createRequest} submitLabel="Submit request" redirectTo="/client/requests/:id">
          <RequestFields plants={c.plants} custom categories={catalog.map(k => ({ id: k.id, name: k.name }))} />
        </ModalForm>
      </>}
      nav={[
        { href: '/client', label: 'Dashboard', tab: 'Home', icon: 'bi-grid-1x2' },
        { href: '/client/services', label: 'Request a service', tab: 'Services', icon: 'bi-plus-square' },
        { href: '/client/requests', label: 'My requests', tab: 'Requests', icon: 'bi-card-checklist', badge: n, badgeClass: 'bg-warning text-dark' },
        { href: '/client/contracts', label: 'Maintenance contracts', short: 'Contracts', icon: 'bi-calendar2-check' },
        { href: '/client/profile', label: 'My profile', icon: 'bi-person-badge' },
      ]}>
      {children}
    </PortalShell></DraftsProvider></HomeCity>
  );
}
