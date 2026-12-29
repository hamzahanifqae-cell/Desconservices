/* Portal frame: sidebar with the profile at its foot, top bar with search, messages, notifications and full screen. */
import type { ReactNode } from 'react';
import { logout } from '@/actions/auth';
import { markNotificationsRead } from '@/actions/portal';
import type { Role } from '@/lib/format';
import { getCatalogLooks, type ChatRow } from '@/lib/queries';
import { AppTabs, AppTitle, InstallCard, UpdateBanner } from './app-shell';
import { MessagesMenu } from './chat';
import { Tones } from './tones';
import { LooksProvider } from './service-logos';
import { AutoRefresh, Bell, FullscreenToggle, PageTitle, QuickSearch, Sidebar, SidebarToggle, type NavItem, type NotificationItem } from './interactive';

const LABEL: Record<Role, string> = { admin: 'Admin portal', client: 'Client portal', employee: 'Employee portal' };

export async function PortalShell({ role, nav, name, photo, sub, notifications, chats, topExtra, quick, children }: {
  role: Role; nav: NavItem[]; name: string; photo?: string | null; sub: string; notifications: NotificationItem[]; chats: ChatRow[]; topExtra?: ReactNode; quick?: ReactNode; children: ReactNode;
}) {
  return (
    <LooksProvider value={await getCatalogLooks()}>
      <Sidebar nav={nav} portalLabel={LABEL[role]} name={name} photo={photo} sub={sub} logoutAction={logout.bind(null, role)} />
      <div className="ff-main">
        <header className="ff-topbar">
          <SidebarToggle />
          <AppTitle nav={nav} />
          <QuickSearch role={role} />
          <div className="ms-auto d-flex flex-shrink-0 align-items-center gap-1">
            {topExtra && <span className="app-top-extra">{topExtra}</span>}
            <MessagesMenu role={role} chats={chats} />
            <Bell items={notifications} markRead={markNotificationsRead.bind(null, role)} />
            <FullscreenToggle />
          </div>
        </header>
        <main className="ff-content"><PageTitle nav={nav} /><InstallCard home={nav[0].href} />{children}</main>
      </div>
      <AppTabs nav={nav} quick={quick} account={{ name, sub, photo, logoutAction: logout.bind(null, role), findJob: role === 'employee' }} />
      <AutoRefresh />
      <Tones role={role} />
      <UpdateBanner />
    </LooksProvider>
  );
}
