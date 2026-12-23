import RegisterFlow from '@/components/auth/RegisterFlow';

export const metadata = { title: 'Volunteer Registration' };

export default function VolunteerRegisterPage() {
  return <RegisterFlow initialType="volunteer" />;
}
