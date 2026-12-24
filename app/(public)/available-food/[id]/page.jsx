import { notFound } from 'next/navigation';
import Link from 'next/link';
import mongoose from 'mongoose';
import {
  faArrowLeft,
  faArrowRight,
  faBox,
  faChevronRight,
  faCircleCheck,
  faCircleInfo,
  faClock,
  faHourglassHalf,
  faLocationDot,
  faLock,
  faQrcode,
  faShieldHalved,
  faSnowflake,
  faStore,
  faTriangleExclamation,
  faUser,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/anim/Reveal';
import { cn } from '@/utils/cn';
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
import SafetyPanel from '@/components/public/SafetyPanel';
import ReportDisputeActions from '@/components/dashboard/ReportDisputeActions';
import ExpiryChip from '@/components/public/ExpiryChip';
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

  const keyFacts = [
    { icon: faBox, label: 'Quantity', value: formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit)) },
    { icon: faSnowflake, label: 'Storage', value: STORAGE_MAP[shaped.storageConditions] },
    { icon: faLocationDot, label: 'Pickup area', value: `${shaped.pickupArea}, Karachi` },
    { icon: faClock, label: 'Pickup closes', value: formatShortDateTime(shaped.pickupWindowEnd) },
  ];

  return (
    <section className="relative overflow-hidden bg-canvas py-8 sm:py-10">
      <div className="pointer-events-none absolute -right-32 top-0 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      <div className="container-x relative">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted" aria-label="Breadcrumb">
          <Link href="/" className="rounded-md font-medium transition hover:text-softemerald">
            Home
          </Link>
          <Icon icon={faChevronRight} className="h-3 w-3 text-muted/60" />
          <Link href="/available-food" className="rounded-md font-medium transition hover:text-softemerald">
            Available Food
          </Link>
          <Icon icon={faChevronRight} className="h-3 w-3 text-muted/60" />
          <span className="max-w-[55vw] truncate font-semibold text-ink" aria-current="page">
            {shaped.title}
          </span>
        </nav>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.12fr_0.88fr] lg:items-start">
          <div className="min-w-0 space-y-6">
            <Reveal className="card overflow-hidden shadow-lift">
              <div className="relative aspect-[16/9] bg-emerald-50">
                <FoodImage
                  src={shaped.imageUrl || categoryImage(shaped.category)}
                  alt={shaped.title}
                  sizes="(max-width: 1024px) 100vw, 720px"
                  priority
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-forest-900/60 to-transparent" aria-hidden="true" />
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <Badge tone="dark" className="bg-forest/90 backdrop-blur">
                    {categoryLabel(shaped.category)}
                  </Badge>
                  <StatusBadge status={shaped.status} className="shadow-soft" />
                  {shaped.descriptionAiGenerated ? (
                    <Badge tone="slate" className="border-white/40 bg-graphite/90 text-softemerald backdrop-blur">
                      <Icon icon={faWandMagicSparkles} className="h-3 w-3" />
                      AI-assisted description
                    </Badge>
                  ) : null}
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-graphite/95 px-3.5 py-1.5 text-xs font-bold text-softemerald shadow-soft backdrop-blur">
                    <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald" />
                    {shaped.pickupArea}, Karachi · approximate area
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-soft backdrop-blur',
                      closingSoon ? 'bg-[#332B1C]/95 text-[#D9B878]' : 'bg-mint/95 text-softemerald'
                    )}
                  >
                    <Icon icon={closingSoon ? faHourglassHalf : faClock} className="h-3.5 w-3.5" />
                    {timeUntil(shaped.pickupWindowEnd)}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <h1 className="text-balance font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                  {shaped.title}
                </h1>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  <span>Listed {relativeTime(shaped.createdAt)}</span>
                  <span className="h-1 w-1 rounded-full bg-line" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1.5">
                    <Icon icon={faLock} className="h-3 w-3 text-emerald" />
                    Exact address shared after the donor accepts a request
                  </span>
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {keyFacts.map((fact) => (
                    <div key={fact.label} className="rounded-2xl bg-soft px-4 py-3.5">
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                        <Icon icon={fact.icon} className="h-3.5 w-3.5 text-emerald" />
                        {fact.label}
                      </dt>
                      <dd className="mt-1.5 text-sm font-bold leading-snug text-ink">{fact.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-7">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">About this food</h2>
                  <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{shaped.description}</p>
                  {shaped.descriptionAiGenerated ? (
                    <p className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-xs font-medium text-muted">
                      <Icon icon={faCircleInfo} className="h-3.5 w-3.5 text-emerald" />
                      Description drafted with AI and reviewed by the donor
                    </p>
                  ) : null}
                </div>

                {shaped.specialInstructions ? (
                  <div className="mt-6 rounded-3xl border border-line bg-canvas p-5">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                      <Icon icon={faCircleInfo} className="h-4 w-4 text-emerald" />
                      Handling instructions from the donor
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{shaped.specialInstructions}</p>
                  </div>
                ) : null}

                <div className="mt-6 flex items-start gap-3 rounded-3xl border border-[#5A4A2A] bg-[#2E2A1E] p-5 text-sm leading-relaxed text-[#D9B878]">
                  <Icon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>
                    <strong className="font-extrabold">Not safety-certified.</strong> {SAFETY_DISCLAIMER} Details on this
                    page are declared by the donor.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="grid gap-6 sm:grid-cols-2">
              <Reveal className="card p-6 sm:p-7">
                <h2 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ink">
                  <span className="icon-tile h-10 w-10 rounded-xl">
                    <Icon icon={faClock} className="h-4 w-4" />
                  </span>
                  Timing
                </h2>
                <ol className="relative mt-6 space-y-5">
                  <span className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-emerald/50 via-emerald/25 to-transparent" aria-hidden="true" />
                  {[
                    { label: 'Prepared', value: formatDateTime(shaped.preparationAt) },
                    { label: 'Pickup window opens', value: formatDateTime(shaped.pickupWindowStart) },
                    { label: 'Pickup window closes', value: formatDateTime(shaped.pickupWindowEnd), strong: true },
                  ].map((row) => (
                    <li key={row.label} className="relative flex gap-4 pl-1">
                      <span
                        className={cn(
                          'relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-[3px] border-charcoal shadow-soft',
                          row.strong ? 'bg-emerald' : 'bg-emerald-200'
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{row.label}</p>
                        <p className={cn('mt-0.5 text-sm', row.strong ? 'font-extrabold text-softemerald' : 'font-semibold text-ink')}>
                          {row.value}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p
                  className={cn(
                    'mt-6 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold',
                    closingSoon ? 'bg-[#332B1C] text-[#D9B878]' : 'bg-mint text-softemerald'
                  )}
                >
                  <Icon icon={closingSoon ? faHourglassHalf : faClock} className="h-3.5 w-3.5" />
                  {timeUntil(shaped.pickupWindowEnd)}
                </p>
              </Reveal>

              <Reveal delay={0.06} className="card p-6 sm:p-7">
                <h2 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ink">
                  <span className="icon-tile h-10 w-10 rounded-xl">
                    <Icon icon={faStore} className="h-4 w-4" />
                  </span>
                  Listed by
                </h2>
                <div className="mt-6 flex items-center gap-3.5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-3xl bg-mint text-softemerald">
                    <Icon icon={faUser} className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate font-display text-[16px] font-extrabold text-ink">
                      <span className="truncate">{shaped.donorName}</span>
                      <Icon icon={faCircleCheck} className="h-4 w-4 shrink-0 text-emerald" />
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {shaped.donorType ? `${shaped.donorType} · Karachi` : 'Registered donor · Karachi'}
                    </p>
                  </div>
                </div>
                <p className="mt-5 rounded-2xl bg-soft px-4 py-3.5 text-[13px] leading-relaxed text-muted">
                  The exact pickup address is shared with the organization whose request the donor accepts. Public
                  listings show the area only.
                </p>
                <Link
                  href="/how-it-works"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-emerald transition hover:text-softemerald"
                >
                  How pickup verification works
                  <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
                </Link>
              </Reveal>
            </div>

            <Reveal className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
                <div>
                  <h2 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ink">
                    <span className="icon-tile h-10 w-10 rounded-xl">
                      <Icon icon={faLocationDot} className="h-4 w-4" />
                    </span>
                    Approximate pickup area
                  </h2>
                  <p className="mt-1 pl-[52px] text-xs text-muted">Map circle shows the area, not the exact address</p>
                </div>
                <Badge tone="mint">
                  <Icon icon={faLocationDot} className="h-3.5 w-3.5" />
                  {shaped.pickupArea}
                </Badge>
              </div>
              {coords ? (
                <div className="p-4">
                  <LocationMap
                    markers={[{ lat: coords.lat, lng: coords.lng, label: `${shaped.pickupArea} (approximate area)`, type: 'donation' }]}
                    radiusKm={1.6}
                    height={280}
                  />
                </div>
              ) : (
                <p className="px-6 py-10 text-center text-sm text-muted">Map preview is not available for this area.</p>
              )}
            </Reveal>

            <SafetyPanel donation={shaped} />
            <ReportDisputeActions donationId={shaped._id} status={shaped.status} />
          </div>

          {/* Action column */}
          <aside className="min-w-0 lg:sticky lg:top-24">
            <Reveal delay={0.05} className="card relative overflow-hidden p-6 shadow-lift sm:p-7">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep" aria-hidden="true" />
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-white shadow-lift">
                  <Icon icon={faShieldHalved} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold leading-tight text-ink">Request this donation</h2>
                  <p className="text-xs font-medium text-muted">Verified welfare organizations only</p>
                </div>
                <StatusBadge status={shaped.status} className="ml-auto shrink-0" />
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-soft px-2 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Quantity</dt>
                  <dd className="num mt-1 truncate text-[13px] font-extrabold text-ink" title={formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))}>
                    {formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))}
                  </dd>
                </div>
                <div className="rounded-2xl bg-soft px-2 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Area</dt>
                  <dd className="mt-1 truncate text-[13px] font-extrabold text-ink" title={shaped.pickupArea}>
                    {shaped.pickupArea}
                  </dd>
                </div>
                <div className="rounded-2xl bg-soft px-2 py-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">Closes</dt>
                  <dd className={cn('mt-1 truncate text-[13px] font-extrabold', closingSoon ? 'text-[#D9B878]' : 'text-softemerald')}>
                    {timeUntil(shaped.pickupWindowEnd).replace(' left', '')}
                  </dd>
                </div>
              </dl>

              {!viewerState.authenticated ? (
                <div className="mt-5">
                  <p className="text-sm leading-relaxed text-muted">
                    Only verified welfare organizations can request donations. Sign in to your organization account or
                    register your organization for admin verification.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    <Button href={`/login?next=/available-food/${donation._id}`} className="w-full shadow-lift" size="lg">
                      Sign in to request
                      <Icon icon={faArrowRight} className="h-4 w-4" />
                    </Button>
                    <Button href="/register/welfare" variant="outline" className="w-full" size="lg">
                      Register a welfare organization
                    </Button>
                  </div>
                  <p className="mt-4 text-center text-xs text-muted">
                    New to FoodBridge?{' '}
                    <Link href="/how-it-works" className="link">
                      See how it works
                    </Link>
                  </p>
                </div>
              ) : viewerState.role !== 'welfare' ? (
                <div className="mt-5">
                  <p className="text-sm leading-relaxed text-muted">
                    You are signed in as a {viewerState.role === 'donor' ? 'donor' : 'administrator'}. Only verified
                    welfare organizations can request donations.
                  </p>
                  <Button href={ROLE_HOME[viewerState.role] || '/'} variant="outline" className="mt-5 w-full" size="lg">
                    Go to my dashboard
                  </Button>
                  {viewerState.role === 'donor' ? (
                    <Link href="/login" className="mt-4 block text-center text-[13px] font-medium text-muted transition hover:text-softemerald">
                      Want to collect food instead? Sign in with a welfare organization account.
                    </Link>
                  ) : null}
                </div>
              ) : viewerState.orgVerification !== 'approved' ? (
                <div className="mt-5">
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#5A4A2A] bg-[#2E2A1E] p-4 text-sm leading-relaxed text-[#D9B878]">
                    <Icon icon={faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      {viewerState.orgVerification === 'pending'
                        ? 'Your organization is waiting for admin verification. You can request food as soon as an admin approves your profile.'
                        : viewerState.orgVerification === 'rejected'
                          ? 'Your organization verification was rejected. Update your profile and resubmit it for review.'
                          : 'Complete your organization profile to request verification.'}
                    </p>
                  </div>
                  <Button href="/welfare/profile" variant="outline" className="mt-4 w-full" size="lg">
                    {viewerState.orgVerification === 'none' ? 'Complete organization profile' : 'Open organization profile'}
                  </Button>
                </div>
              ) : viewerState.alreadyRequested ? (
                <div className="mt-5">
                  <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-mint/70 p-4 text-sm leading-relaxed text-softemerald">
                    <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                    <p>
                      Your organization already sent a request for this donation. You will get a notification when the
                      donor responds.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-canvas px-4 py-3.5">
                    <span className="text-sm font-semibold text-ink">Request status</span>
                    <StatusBadge status={viewerState.requestStatus} />
                  </div>
                  <Button href="/welfare/requests" variant="outline" className="mt-4 w-full" size="lg">
                    View my requests
                  </Button>
                </div>
              ) : (
                <div className="mt-5">
                  <p className="text-sm leading-relaxed text-muted">
                    Requesting as <strong className="font-bold text-ink">{viewerState.orgName}</strong>. The donor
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

              <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-xs leading-relaxed text-muted">
                <p className="flex items-start gap-2">
                  <Icon icon={faClock} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                  Pickup closes {formatShortDateTime(shaped.pickupWindowEnd)}. Inspect the food before you accept it at
                  handover.
                </p>
                <p className="flex items-start gap-2">
                  <Icon icon={faQrcode} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                  Collection is confirmed with a one-time pickup code or QR after the donor marks the donation ready.
                </p>
              </div>
            </Reveal>

            <Link
              href="/available-food"
              className="mt-5 inline-flex items-center gap-2 rounded-xl text-sm font-bold text-emerald transition hover:text-softemerald"
            >
              <Icon icon={faArrowLeft} className="h-4 w-4" />
              Back to all available food
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
