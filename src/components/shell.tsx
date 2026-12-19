/* Portal frame: sidebar, top bar with search, notifications and user menu. */
import type { ReactNode } from 'react';
import { logout } from '@/actions/auth';
import { markNotificationsRead } from '@/actions/portal';
import type { Role } from '@/lib/format';
import { AutoRefresh, Bell, PageTitle, QuickSearch, Sidebar, SidebarToggle, UserMenu, type NavItem, type NotificationItem } from './interactive';

const LABEL: Record<Role, string> = { admin: 'Admin portal', client: 'Client portal', employee: 'Employee portal' };

export function PortalShell({ role, nav, name, sub, notifications, topExtra, children }: {
  role: Role; nav: NavItem[]; name: string; sub: string; notifications: NotificationItem[]; topExtra?: ReactNode; children: ReactNode;
}) {
  const logoutAction = logout.bind(null, role);
  return (
    <>
      <Sidebar nav={nav} portalLabel={LABEL[role]} name={name} sub={sub} logoutAction={logoutAction} />
      <div className="ff-main">
        <header className="ff-topbar">
          <SidebarToggle />
          <QuickSearch role={role} />
          <div className="ms-auto d-flex align-items-center gap-1">
            {topExtra && <span className="me-2">{topExtra}</span>}
            <Bell items={notifications} markRead={markNotificationsRead.bind(null, role)} />
            <UserMenu name={name} sub={sub} logoutAction={logoutAction} links={nav} />
          </div>
        </header>
        <main className="ff-content"><PageTitle nav={nav} />{children}</main>
      </div>
      <AutoRefresh />
    </>
  );
}
