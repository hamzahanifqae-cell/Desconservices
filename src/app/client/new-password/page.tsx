/* Where a client lands after signing in with the password from the email: the portal is only a picture behind the pop-up, and no client data is loaded. */
import { redirect } from 'next/navigation';
import { clientToChange } from '@/lib/auth';
import { clientNav } from '@/lib/client-nav';
import { NewPasswordBox } from '@/components/new-password';
import { PortalShell } from '@/components/shell';
import { PageSkeleton } from '@/components/ui';

export const metadata = { title: 'Change your password' };

export default async function NewPassword() {
  const c = await clientToChange();
  if (!c) redirect('/client'); // already changed, or signed out: that page knows where to go
  return (
    <>
      <div inert><PortalShell role="client" name={c.contactName} sub={c.email} notifications={[]} chats={[]} nav={clientNav()}><PageSkeleton /></PortalShell></div>
      <NewPasswordBox email={c.email} />
    </>
  );
}
