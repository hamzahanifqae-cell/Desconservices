import { count, eq, inArray } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { requireAdmin } from '@/lib/auth';
import { viewerOf } from '@/lib/format';
import { getChats, getNotifications } from '@/lib/queries';
import { PortalShell } from '@/components/shell';
import { EmergencyAlarm } from '@/components/emergency-alarm';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  const [[{ n }], [{ apps }]] = await Promise.all([
    db.select({ n: count() }).from(s.requests).where(inArray(s.requests.status, ['new', 'review'])),
    db.select({ apps: count() }).from(s.clientApplications).where(eq(s.clientApplications.status, 'pending')),
  ]);
  const [notes, chats] = await Promise.all([getNotifications('admin'), getChats(viewerOf('admin', a))]);
  return (
    <PortalShell role="admin" name={a.name} sub="Owner · Super admin" notifications={notes} chats={chats}
      nav={[
        { href: '/admin', label: 'Dashboard', tab: 'Home', icon: 'bi-speedometer2' },
        { href: '/admin/requests', label: 'Requests', tab: 'Requests', icon: 'bi-inbox', badge: n },
        { href: '/admin/workforce', label: 'Workforce', tab: 'Workforce', icon: 'bi-people' },
        { href: '/admin/clients', label: 'Clients', tab: 'Clients', icon: 'bi-buildings', badge: apps || undefined },
        { href: '/admin/services', label: 'Service catalog', icon: 'bi-grid-3x3-gap' },
        { href: '/admin/banner', label: 'Banner', icon: 'bi-megaphone' },
        { href: '/admin/blocked-accounts', label: 'Blocked accounts', icon: 'bi-person-slash' },
        { href: '/admin/blocked-messages', label: 'Blocked messages', icon: 'bi-chat-left-dots' },
        { href: '/admin/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
      ]}>
      <EmergencyAlarm />
      {children}
    </PortalShell>
  );
}
