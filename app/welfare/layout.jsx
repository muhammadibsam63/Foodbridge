import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME } from '@/lib/constants';
import DashboardShell from '@/components/layout/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function WelfareLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/welfare');
  if (user.role !== 'welfare') redirect(ROLE_HOME[user.role] || '/');
  return (
    <DashboardShell role="welfare" user={user}>
      {children}
    </DashboardShell>
  );
}
