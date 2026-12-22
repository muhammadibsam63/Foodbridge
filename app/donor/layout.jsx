import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME } from '@/lib/constants';
import DashboardShell from '@/components/layout/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function DonorLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/donor');
  if (user.role !== 'donor') redirect(ROLE_HOME[user.role] || '/');
  return (
    <DashboardShell role="donor" user={user}>
      {children}
    </DashboardShell>
  );
}
