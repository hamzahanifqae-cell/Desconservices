import { toggleAvailability } from '@/actions/portal';
import { requireEmployee } from '@/lib/auth';
import { getNotifications } from '@/lib/queries';
import { EMP_STATUS } from '@/lib/format';
import { PortalShell } from '@/components/shell';
import { ActionButton } from '@/components/interactive';

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const e = await requireEmployee();
  const notes = await getNotifications(`emp:${e.id}`);
  const btn = { available: 'btn-success', on_job: 'btn-warning', leave: 'btn-danger' }[e.status] ?? 'btn-light';
  return (
    <PortalShell role="employee" name={e.name} sub={`${e.trade} · ${e.city}`} notifications={notes}
      topExtra={<ActionButton className={`btn btn-sm ${btn}`} action={toggleAvailability}><i className="bi bi-circle-fill small" /> {EMP_STATUS[e.status]?.[0]}</ActionButton>}
      nav={[
        { href: '/employee', label: 'My jobs', icon: 'bi-briefcase' },
        { href: '/employee/history', label: 'Job history', icon: 'bi-clock-history' },
        { href: '/employee/profile', label: 'My profile', icon: 'bi-person-badge' },
      ]}>
      {children}
    </PortalShell>
  );
}
