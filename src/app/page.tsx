import { redirect } from 'next/navigation';

// There is no public website: the root address opens the client portal.
// Admin and employee portals live at /admin and /employee.
export default function Root() {
  redirect('/client');
}
