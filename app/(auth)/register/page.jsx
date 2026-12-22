import RegisterFlow from '@/components/auth/RegisterFlow';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Create an Account' };

export default function RegisterPage() {
  return <RegisterFlow />;
}
