import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME } from '@/lib/constants';
import DashboardShell from '@/components/layout/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function VolunteerLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/volunteer');
  if (user.role !== 'volunteer') redirect(ROLE_HOME[user.role] || '/');
  return (
    <DashboardShell role="volunteer" user={user}>
      {children}
    </DashboardShell>
  );
}
