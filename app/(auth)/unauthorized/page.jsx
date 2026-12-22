import UnauthorizedPanel from '@/components/auth/UnauthorizedPanel';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Access Needed' };

export default async function UnauthorizedPage({ searchParams }) {
  const sp = await searchParams;
  return <UnauthorizedPanel next={typeof sp.next === 'string' ? sp.next : ''} />;
}
