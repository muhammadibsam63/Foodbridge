import { notFound } from 'next/navigation';
import Link from 'next/link';
import mongoose from 'mongoose';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Package,
  Refrigerator,
  ShieldCheck,
  Store,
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
import { SAFETY_DISCLAIMER, STORAGE_MAP, categoryImage, categoryLabel, ROLE_HOME, unitLabel } from '@/lib/constants';
import { areaCoords } from '@/lib/geo';
import { publicDonation } from '@/lib/shapes';
import { formatDateTime, formatQuantity, formatShortDateTime, relativeTime, timeUntil } from '@/utils/format';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FoodImage from '@/components/ui/FoodImage';
import LocationMap from '@/components/map/LocationMap';
import RequestForm from '@/components/forms/RequestForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return { title: 'Donation not found' };
  try {
    await connectDB();
    const donation = await Donation.findById(id).select('title category description status pickupWindowEnd').lean();
    if (!donation || !['available', 'requested'].includes(donation.status)) return { title: 'Donation not found' };
    return {
      title: `${donation.title} — Available Food`,
      description: donation.description.slice(0, 150),
    };
  } catch {
    return { title: 'Available Food' };
  }
}

export default async function FoodDetailPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  await connectDB();
  await expireStaleDonations();

  const donation = await Donation.findById(id).lean();
  if (!donation || !['available', 'requested'].includes(donation.status) || new Date(donation.pickupWindowEnd) <= new Date()) {
    notFound();
  }

  const [donorUser, donorProfile, viewer] = await Promise.all([
    UserModel.findById(donation.donor).select('name').lean(),
    DonorProfile.findOne({ user: donation.donor }).select('donorType').lean(),
    getCurrentUser(),
  ]);

  let viewerState = { authenticated: false, role: null };
  if (viewer?.role === 'welfare') {
    const [org, myRequest] = await Promise.all([
      WelfareOrganization.findOne({ user: viewer.id }).lean(),
      DonationRequest.findOne({ donation: donation._id, organization: viewer.id }).select('status').lean(),
    ]);
    viewerState = {
      authenticated: true,
      role: 'welfare',
      orgVerification: org?.verificationStatus || 'none',
      alreadyRequested: !!myRequest,
      requestStatus: myRequest?.status || null,
      orgName: org?.orgName || '',
      contactPerson: org?.contactPerson || '',
      phone: org?.phone || '',
    };
  } else if (viewer) {
    viewerState = { authenticated: true, role: viewer.role };
  }

  const shaped = publicDonation({
    ...donation,
    donorName: donorUser?.name || 'FoodBridge donor',
    donorType: donorProfile?.donorType || null,
  });
  const coords = areaCoords(donation.pickupArea);
  const closingSoon = new Date(donation.pickupWindowEnd).getTime() - Date.now() < 3 * 3600 * 1000;

  return (
    <section className="bg-canvas py-8 sm:py-10">
      <div className="container-x">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-forest">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/available-food" className="hover:text-forest">Available Food</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="truncate font-medium text-ink">{shaped.title}</span>
        </nav>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.12fr_0.88fr] lg:items-start">
          <div className="space-y-6">
            <div className="card overflow-hidden">
              <div className="relative aspect-[16/9] bg-emerald-50">
                <FoodImage src={shaped.imageUrl || categoryImage(shaped.category)} alt={shaped.title} sizes="(max-width: 1024px) 100vw, 720px" priority />
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <Badge tone="dark" className="bg-forest/90 backdrop-blur">{categoryLabel(shaped.category)}</Badge>
                  <StatusBadge status={shaped.status} className="shadow-soft" />
                </div>
              </div>
              <div className="p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h1 className="font-display text-2xl font-extrabold leading-tight text-ink sm:text-[32px]">{shaped.title}</h1>
                  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${closingSoon ? 'bg-[#FDF4DF] text-[#8A5A00]' : 'bg-mint text-forest'}`}>
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {timeUntil(shaped.pickupWindowEnd)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">Listed {relativeTime(shaped.createdAt)} · Pickup area shown approximately</p>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                    <Package className="h-4 w-4 text-emerald" aria-hidden="true" />
                    {formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                    <Refrigerator className="h-4 w-4 text-emerald" aria-hidden="true" />
                    {STORAGE_MAP[shaped.storageConditions]}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-emerald" aria-hidden="true" />
                    {shaped.pickupArea}, Karachi
                  </span>
                </div>

                <div className="mt-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted">About this food</h2>
                  <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{shaped.description}</p>
                  {shaped.descriptionAiGenerated ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs text-muted">
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                      Description drafted with AI and reviewed by the donor
                    </p>
                  ) : null}
                </div>

                {shaped.specialInstructions ? (
                  <div className="mt-6 rounded-2xl border border-line bg-canvas p-4">
                    <h2 className="text-sm font-bold text-ink">Handling instructions from the donor</h2>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{shaped.specialInstructions}</p>
                  </div>
                ) : null}

                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#F6E3B4] bg-[#FDF8EA] p-4 text-sm leading-relaxed text-[#7a5200]">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p>
                    <strong className="font-bold">Not safety-certified.</strong> {SAFETY_DISCLAIMER} Details on this page
                    are declared by the donor.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  <CalendarClock className="h-4 w-4 text-emerald" aria-hidden="true" />
                  Timing
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">Prepared</dt>
                    <dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.preparationAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">Pickup window opens</dt>
                    <dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.pickupWindowStart)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">Pickup window closes</dt>
                    <dd className="mt-0.5 font-medium text-ink">{formatDateTime(shaped.pickupWindowEnd)}</dd>
                  </div>
                </dl>
              </div>

              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  <Store className="h-4 w-4 text-emerald" aria-hidden="true" />
                  Listed by
                </h2>
                <div className="mt-4 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-forest">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{shaped.donorName}</p>
                    <p className="text-xs text-muted">{shaped.donorType ? `${shaped.donorType} · Karachi` : 'Karachi'}</p>
                  </div>
                </div>
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  The exact pickup address is shared with the organization whose request the donor accepts. Public
                  listings show the area only.
                </p>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
                <div>
                  <h2 className="text-[15px] font-bold text-ink">Approximate pickup area</h2>
                  <p className="text-xs text-muted">Map circle shows the area, not the exact address</p>
                </div>
                <Badge tone="mint">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {shaped.pickupArea}
                </Badge>
              </div>
              {coords ? (
                <div className="p-4">
                  <LocationMap markers={[{ lat: coords.lat, lng: coords.lng, label: `${shaped.pickupArea} (approximate area)`, type: 'donation' }]} radiusKm={1.6} height={260} />
                </div>
              ) : (
                <p className="px-6 py-8 text-sm text-muted">Map preview is not available for this area.</p>
              )}
            </div>
          </div>

          {/* Action column */}
          <aside className="lg:sticky lg:top-24">
            <div className="card p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-ink">Request this donation</h2>
              </div>

              {!viewerState.authenticated ? (
                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-muted">
                    Only verified welfare organizations can request donations. Sign in to your organization account or
                    register your organization for admin verification.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    <Button href={`/login?next=/available-food/${donation._id}`} className="w-full">
                      Sign in to request
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button href="/register/welfare" variant="outline" className="w-full">
                      Register a welfare organization
                    </Button>
                  </div>
                </div>
              ) : viewerState.role !== 'welfare' ? (
                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-muted">
                    You are signed in as a {viewerState.role === 'donor' ? 'donor' : 'administrator'}. Only verified
                    welfare organizations can request donations.
                  </p>
                  <Button href={ROLE_HOME[viewerState.role] || '/'} variant="outline" className="mt-5 w-full">
                    Go to my dashboard
                  </Button>
                  {viewerState.role === 'donor' ? (
                    <Link href={`/login`} className="mt-4 block text-center text-[13px] text-muted">
                      Want to collect food instead? Sign in with a welfare organization account.
                    </Link>
                  ) : null}
                </div>
              ) : viewerState.orgVerification !== 'approved' ? (
                <div className="mt-4">
                  <div className="rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] p-4 text-sm leading-relaxed text-[#7a5200]">
                    {viewerState.orgVerification === 'pending'
                      ? 'Your organization is waiting for admin verification. You can request food as soon as an admin approves your profile.'
                      : viewerState.orgVerification === 'rejected'
                        ? 'Your organization verification was rejected. Update your profile and resubmit it for review.'
                        : 'Complete your organization profile to request verification.'}
                  </div>
                  <Button href="/welfare/profile" variant="outline" className="mt-4 w-full">
                    {viewerState.orgVerification === 'none' ? 'Complete organization profile' : 'Open organization profile'}
                  </Button>
                </div>
              ) : viewerState.alreadyRequested ? (
                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-muted">
                    Your organization already sent a request for this donation. You will get a notification when the
                    donor responds.
                  </p>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3">
                    <span className="text-sm font-medium text-ink">Request status</span>
                    <StatusBadge status={viewerState.requestStatus} />
                  </div>
                  <Button href="/welfare/requests" variant="outline" className="mt-4 w-full">
                    View my requests
                  </Button>
                </div>
              ) : (
                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-muted">
                    Requesting as <strong className="font-semibold text-ink">{viewerState.orgName}</strong>. The donor
                    reviews your request. If accepted, the exact pickup address is shared with your organization only.
                  </p>
                  <div className="mt-5">
                    <RequestForm
                      donationId={String(donation._id)}
                      maxQuantity={donation.quantity}
                      unit={donation.quantityUnit}
                      defaults={{ pickupContactName: viewerState.contactPerson, pickupContactPhone: viewerState.phone }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
                <p className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Pickup closes {formatShortDateTime(shaped.pickupWindowEnd)}. Inspect the food before you accept it at
                  handover.
                </p>
              </div>
            </div>

            <Link href="/available-food" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:text-forest">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to all available food
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
