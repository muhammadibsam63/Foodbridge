import { redirect, notFound } from 'next/navigation';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import { getCurrentUser } from '@/lib/auth';
import { toLocalInputValue } from '@/utils/format';
import Link from 'next/link';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import DonationForm from '@/components/forms/DonationForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Edit Donation' };

export default async function EditDonationPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  const user = await getCurrentUser();
  await connectDB();
  const donation = await Donation.findOne({ _id: id, donor: user.id }).lean();
  if (!donation) notFound();
  if (!['draft', 'available'].includes(donation.status)) {
    redirect(`/donor/donations/${id}`);
  }

  const initial = {
    _id: String(donation._id),
    title: donation.title,
    category: donation.category,
    description: donation.description,
    descriptionAiGenerated: !!donation.descriptionAiGenerated,
    quantity: donation.quantity,
    quantityUnit: donation.quantityUnit,
    preparationAt: toLocalInputValue(donation.preparationAt),
    pickupWindowStart: toLocalInputValue(donation.pickupWindowStart),
    pickupWindowEnd: toLocalInputValue(donation.pickupWindowEnd),
    storageConditions: donation.storageConditions,
    imageUrl: donation.imageUrl || '',
    pickupArea: donation.pickupArea,
    pickupAddress: donation.pickupAddress,
    specialInstructions: donation.specialInstructions || '',
  };

  return (
    <div>
      <Link href={`/donor/donations/${id}`} className="group mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald">
        <Icon icon={faArrowLeft} className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        Back to donation
      </Link>
      <PageHeader
        eyebrow="Edit donation"
        title={`Edit "${donation.title}"`}
        description="Only draft or available donations can be edited. You will confirm the safety details again before publishing."
      />
      <DonationForm initial={initial} defaultArea={donation.pickupArea} />
    </div>
  );
}
