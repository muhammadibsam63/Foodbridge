import AccountStatusPanel from '@/components/auth/AccountStatusPanel';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Account Status' };

export default async function AccountStatusPage({ searchParams }) {
  const sp = await searchParams;
  const status = ['pending', 'approved', 'rejected'].includes(sp.status) ? sp.status : '';
  return <AccountStatusPanel status={status} />;
}
