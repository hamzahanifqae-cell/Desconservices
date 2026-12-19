import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { LoginView } from '@/components/login-view';

export const metadata = { title: 'Admin sign-in' };
export default async function Page() {
  if (await currentAdmin()) redirect('/admin');
  return <LoginView role="admin" demo={[]} />;
}
