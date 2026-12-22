import { connectDB } from '@/lib/mongodb';
import DonorProfile from '@/models/DonorProfile';
import { getCurrentUser } from '@/lib/auth';
import PageHeader from '@/components/dashboard/PageHeader';
import DonationForm from '@/components/forms/DonationForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Add Food Donation' };

export default async function NewDonationPage() {
  const user = await getCurrentUser();
  await connectDB();
  const profile = await DonorProfile.findOne({ user: user.id }).select('area').lean();

  return (
    <div>
      <PageHeader
        eyebrow="New donation"
        title="Add a food donation"
        description="Give clear details so verified welfare organizations can decide quickly. Safety rules are checked on the server before your listing goes live."
      />
      <DonationForm defaultArea={profile?.area || ''} />
    </div>
  );
}
