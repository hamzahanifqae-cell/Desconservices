import { redirect } from 'next/navigation';
import { currentClient } from '@/lib/auth';
import { LoginView } from '@/components/login-view';

export const metadata = { title: 'Client sign-in' };
export default async function Page() {
  if (await currentClient()) redirect('/client');
  return <LoginView role="client" demo={[]} />;
}
