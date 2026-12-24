import { connectDB } from '@/lib/mongodb';
import DonorProfile from '@/models/DonorProfile';
import { getCurrentUser } from '@/lib/auth';
import Link from 'next/link';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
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
      <Link href="/donor/donations" className="group mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald">
        <Icon icon={faArrowLeft} className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        Back to my donations
      </Link>
      <PageHeader
        eyebrow="New donation"
        title="Add a food donation"
        description="Give clear details so verified welfare organizations can decide quickly. Safety rules are checked on the server before your listing goes live."
      />
      <DonationForm defaultArea={profile?.area || ''} />
    </div>
  );
}
