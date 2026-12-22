import LoginForm from '@/components/auth/LoginForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Sign In' };

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  return <LoginForm next={typeof sp.next === 'string' ? sp.next : ''} />;
}
