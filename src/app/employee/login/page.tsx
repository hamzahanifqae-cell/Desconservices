import { redirect } from 'next/navigation';
import { currentEmployee } from '@/lib/auth';
import { LoginView } from '@/components/login-view';

export const metadata = { title: 'Employee sign-in' };
export default async function Page() {
  if (await currentEmployee()) redirect('/employee');
  return <LoginView role="employee" demo={[]} />;
}
