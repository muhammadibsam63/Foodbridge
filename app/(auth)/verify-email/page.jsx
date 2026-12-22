import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Verify Email' };

export default async function VerifyEmailPage({ searchParams }) {
  const sp = await searchParams;
  return <VerifyEmailPanel token={typeof sp.token === 'string' ? sp.token : ''} />;
}
