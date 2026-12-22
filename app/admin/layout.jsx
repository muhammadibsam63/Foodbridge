import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME } from '@/lib/constants';
import DashboardShell from '@/components/layout/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'admin') redirect(ROLE_HOME[user.role] || '/');
  return (
    <DashboardShell role="admin" user={user}>
      {children}
    </DashboardShell>
  );
}
