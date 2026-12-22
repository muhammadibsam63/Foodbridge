import ResetPasswordForm from '@/components/auth/ResetPasswordForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Reset Password' };

export default async function ResetPasswordPage({ searchParams }) {
  const sp = await searchParams;
  return <ResetPasswordForm token={typeof sp.token === 'string' ? sp.token : ''} />;
}
