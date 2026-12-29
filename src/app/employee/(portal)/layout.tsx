import { toggleAvailability } from '@/actions/portal';
import { requireEmployee } from '@/lib/auth';
import { getChats, getNotifications } from '@/lib/queries';
import { EMP_STATUS, photoUrl, viewerOf } from '@/lib/format';
import { PortalShell } from '@/components/shell';
import { NextJob } from '@/components/employee';
import { ActionButton } from '@/components/interactive';

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const e = await requireEmployee();
  const [notes, chats] = await Promise.all([getNotifications(`emp:${e.id}`), getChats(viewerOf('employee', e))]);
  const btn = { available: 'btn-success', on_job: 'btn-warning', leave: 'btn-danger' }[e.status] ?? 'btn-light';
  return (
    <PortalShell role="employee" name={e.name} photo={photoUrl(e)} sub={`${e.trade} · ${e.city}`} notifications={notes} chats={chats}
      topExtra={<ActionButton className={`btn btn-sm ${btn}`} action={toggleAvailability}><i className="bi bi-circle-fill small" /> {EMP_STATUS[e.status]?.[0]}</ActionButton>}
      nav={[
        { href: '/employee', label: 'My jobs', tab: 'Jobs', icon: 'bi-briefcase' },
        { href: '/employee/history', label: 'Job history', tab: 'History', icon: 'bi-clock-history' },
        { href: '/employee/profile', label: 'My profile', tab: 'Profile', icon: 'bi-person-badge' },
      ]}>
      {children}
      <NextJob empId={e.id} />
    </PortalShell>
  );
}
