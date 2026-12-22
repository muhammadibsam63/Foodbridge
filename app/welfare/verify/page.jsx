import VerifyPickup from '@/components/welfare/VerifyPickup';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Pickup Verification' };

export default async function WelfareVerifyPage({ searchParams }) {
  const sp = await searchParams;
  return (
    <VerifyPickup
      token={typeof sp.token === 'string' ? sp.token : ''}
      presetRequestId={typeof sp.requestId === 'string' ? sp.requestId : ''}
    />
  );
}
