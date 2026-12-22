import Link from 'next/link';
import { notFound } from 'next/navigation';
import mongoose from 'mongoose';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Clock,
  Info,
  MapPin,
  Package,
  Refrigerator,
  ShieldCheck,
  User,
} from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import UserModel from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import WelfareOrganization from '@/models/WelfareOrganization';
import DonationRequest from '@/models/DonationRequest';
import { getCurrentUser } from '@/lib/auth';
import { expireStaleDonations } from '@/lib/lifecycle';
import { SAFETY_DISCLAIMER, STORAGE_MAP, categoryImage, categoryLabel, unitLabel } from '@/lib/constants';
import { areaCoords } from '@/lib/geo';
import { publicDonation } from '@/lib/shapes';
import { formatDateTime, formatQuantity, relativeTime, timeUntil } from '@/utils/format';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FoodImage from '@/components/ui/FoodImage';
import LocationMap from '@/components/map/LocationMap';
import RequestForm from '@/components/forms/RequestForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Food Details' };

export default async function WelfareFoodDetailPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  const user = await getCurrentUser();
  await connectDB();
  await expireStaleDonations();

  const donation = await Donation.findById(id).lean();
  if (!donation) notFound();

  const [org, myRequest, donorUser, donorProfile] = await Promise.all([
    WelfareOrganization.findOne({ user: user.id }).lean(),
    DonationRequest.findOne({ donation: donation._id, organization: user.id }).lean(),
    UserModel.findById(donation.donor).select('name').lean(),
    DonorProfile.findOne({ user: donation.donor }).select('donorType').lean(),
  ]);

  const isLive = ['available', 'requested'].includes(donation.status) && new Date(donation.pickupWindowEnd) > new Date();
  const closedForPublic = !isLive && !myRequest;

  if (closedForPublic) {
    return (
      <div>
        <Link href="/welfare/browse" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:text-forest">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to browse
        </Link>
        <div className="card p-10 text-center">
          <h1 className="font-display text-xl font-extrabold text-ink">This donation is no longer available</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            &quot;{donation.title}&quot; is no longer open for new requests. It may have been accepted, cancelled or expired.
          </p>
          <Button href="/welfare/browse" className="mt-5">Browse live donations</Button>
        </div>
      </div>
    );
  }

  const shaped = publicDonation({
    ...donation,
    donorName: ['approved', 'completed'].includes(myRequest?.status || '') ? donorUser?.name || 'FoodBridge donor' : 'FoodBridge donor',
    donorType: donorProfile?.donorType || null,
  });
  const coords = areaCoords(donation.pickupArea);
  const closingSoon = new Date(donation.pickupWindowEnd).getTime() - Date.now() < 3 * 3600 * 1000;
  const approved = org?.verificationStatus === 'approved';
  const revealed = myRequest && ['approved', 'completed'].includes(myRequest.status);

  return (
    <div>
      <Link href="/welfare/browse" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:text-forest">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to browse
      </Link>

      <div className="grid gap-6 xl:grid-cols-[1.12fr_0.88fr] xl:items-start">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative aspect-[16/9] bg-emerald-50">
              <FoodImage src={shaped.imageUrl || categoryImage(shaped.category)} alt={shaped.title} sizes="(max-width: 1280px) 100vw, 720px" priority />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone="dark" className="bg-forest/90 backdrop-blur">{categoryLabel(shaped.category)}</Badge>
                {isLive ? <StatusBadge status={shaped.status} className="shadow-soft" /> : null}
              </div>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="font-display text-2xl font-extrabold leading-tight text-ink sm:text-[30px]">{shaped.title}</h1>
                {isLive ? (
                  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${closingSoon ? 'bg-[#FDF4DF] text-[#8A5A00]' : 'bg-mint text-forest'}`}>
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {timeUntil(shaped.pickupWindowEnd)}
                  </span>
                ) : (
                  <StatusBadge status={shaped.status} />
                )}
              </div>
              <p className="mt-1.5 text-xs text-muted">Listed {relativeTime(shaped.createdAt)} · Pickup area shown approximately</p>

              <div className="mt-5 flex flex-wrap gap-2.5 text-sm">
                <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                  <Package className="h-4 w-4 text-emerald" aria-hidden="true" /> {formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                  <Refrigerator className="h-4 w-4 text-emerald" aria-hidden="true" /> {STORAGE_MAP[shaped.storageConditions]}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                  <MapPin className="h-4 w-4 text-emerald" aria-hidden="true" /> {shaped.pickupArea}
                </span>
              </div>

              <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{shaped.description}</p>
              {shaped.descriptionAiGenerated ? (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs text-muted">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" /> Description drafted with AI and reviewed by the donor
                </p>
              ) : null}

              {shaped.specialInstructions ? (
                <div className="mt-5 rounded-2xl border border-line bg-canvas p-4">
                  <h2 className="text-sm font-bold text-ink">Handling instructions from the donor</h2>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{shaped.specialInstructions}</p>
                </div>
              ) : null}

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#F6E3B4] bg-[#FDF8EA] p-4 text-sm leading-relaxed text-[#7a5200]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p><strong className="font-bold">Not safety-certified.</strong> {SAFETY_DISCLAIMER} Inspect the food before you accept it at handover.</p>
              </div>
            </div>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                <CalendarClock className="h-4 w-4 text-emerald" aria-hidden="true" /> Timing
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Prepared</dt><dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.preparationAt)}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Pickup opens</dt><dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.pickupWindowStart)}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Pickup closes</dt><dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.pickupWindowEnd)}</dd></div>
              </dl>
            </section>
            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                <User className="h-4 w-4 text-emerald" aria-hidden="true" /> Donor
              </h2>
              <p className="mt-4 text-sm font-bold text-ink">{shaped.donorName}</p>
              <p className="text-xs text-muted">{shaped.donorType ? `${shaped.donorType} · Karachi` : 'Karachi'}</p>
              <p className="mt-4 text-[13px] leading-relaxed text-muted">
                {revealed ? 'Exact pickup address:' : 'The exact pickup address is shared here after the donor accepts your request.'}
              </p>
              {revealed ? <p className="mt-1 text-sm font-semibold text-ink">{donation.pickupAddress}</p> : null}
            </section>
          </div>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
              <div>
                <h2 className="text-[15px] font-bold text-ink">Approximate pickup area</h2>
                <p className="text-xs text-muted">Map circle shows the area, not the exact address</p>
              </div>
              <Badge tone="mint"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {shaped.pickupArea}</Badge>
            </div>
            {coords ? (
              <div className="p-4">
                <LocationMap markers={[{ lat: coords.lat, lng: coords.lng, label: `${shaped.pickupArea} (approximate area)`, type: 'donation' }]} radiusKm={1.6} height={250} />
              </div>
            ) : (
              <p className="px-6 py-8 text-sm text-muted">Map preview is not available for this area.</p>
            )}
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <section className="card p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">Request this donation</h2>
            </div>

            {!approved ? (
              <div className="mt-4">
                <div className="rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] p-4 text-sm leading-relaxed text-[#7a5200]">
                  {org?.verificationStatus === 'rejected'
                    ? 'Your organization verification was rejected. Update your profile and resubmit it for review before requesting food.'
                    : 'Your organization is waiting for admin verification. You can request food as soon as an admin approves your profile.'}
                </div>
                <Button href="/welfare/profile" variant="outline" className="mt-4 w-full">Open organization profile</Button>
              </div>
            ) : myRequest ? (
              <div className="mt-4">
                <p className="text-sm leading-relaxed text-muted">
                  Your organization sent a request for this donation. You will get a notification when the donor responds.
                </p>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3">
                  <span className="text-sm font-medium text-ink">Request status</span>
                  <StatusBadge status={myRequest.status} />
                </div>
                {myRequest.donorResponseNote ? (
                  <p className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                    <span className="font-semibold text-ink">Donor note: </span>{myRequest.donorResponseNote}
                  </p>
                ) : null}
                <Button href={myRequest.status === 'approved' ? '/welfare/accepted' : '/welfare/requests'} className="mt-4 w-full">
                  {myRequest.status === 'approved' ? 'Open accepted donations' : 'View my requests'}
                </Button>
              </div>
            ) : !isLive ? (
              <p className="mt-4 rounded-xl border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">
                This donation is no longer open for new requests.
              </p>
            ) : (
              <div className="mt-4">
                <p className="text-sm leading-relaxed text-muted">
                  Requesting as <strong className="font-semibold text-ink">{org.orgName}</strong>. The donor reviews every
                  request. If accepted, the exact pickup address is shared with your organization only.
                </p>
                <div className="mt-5">
                  <RequestForm
                    donationId={String(donation._id)}
                    maxQuantity={donation.quantity}
                    unit={donation.quantityUnit}
                    defaults={{ pickupContactName: org.contactPerson, pickupContactPhone: org.phone }}
                  />
                </div>
              </div>
            )}
          </section>

          <p className="rounded-2xl border border-line bg-white px-4 py-3.5 text-[12px] leading-relaxed text-muted">
            Pickup verification uses a one-time 6-digit code or QR token from the donor. Each code works once.
          </p>
        </aside>
      </div>
    </div>
  );
}
