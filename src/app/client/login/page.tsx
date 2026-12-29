import { redirect } from 'next/navigation';
import { clientToChange, currentClient } from '@/lib/auth';
import { LoginView } from '@/components/login-view';

export const metadata = { title: 'Client sign-in' };
export default async function Page() {
  if (await currentClient() || await clientToChange()) redirect('/client');
  return <LoginView role="client" demo={[]} />;
}
