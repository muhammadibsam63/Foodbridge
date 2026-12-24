import Link from 'next/link';
import { notFound } from 'next/navigation';
import mongoose from 'mongoose';
import {
  faArrowLeft,
  faBoxOpen,
  faCalendarCheck,
  faCircleCheck,
  faCircleInfo,
  faClock,
  faHandHoldingHeart,
  faLocationDot,
  faQrcode,
  faShieldHalved,
  faTemperatureHalf,
  faTriangleExclamation,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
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
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import Stagger from '@/components/dashboard/Stagger';
import { InfoTile, SectionCard } from '@/components/dashboard/blocks';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FoodImage from '@/components/ui/FoodImage';
import LocationMap from '@/components/map/LocationMap';
import SafetyPanel from '@/components/public/SafetyPanel';
import ReportDisputeActions from '@/components/dashboard/ReportDisputeActions';
import ExpiryChip from '@/components/public/ExpiryChip';
import RequestForm from '@/components/forms/RequestForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Food Details' };

const REQUEST_STEPS = [
  { icon: faHandHoldingHeart, title: 'Send a request', text: 'Tell the donor how much you can collect and your plan.' },
  { icon: faCircleCheck, title: 'Donor accepts', text: 'The exact pickup address is shared with your organization only.' },
  { icon: faQrcode, title: 'Verify at handover', text: 'Enter the donor one-time code or scan the QR.' },
  { icon: faTruckFast, title: 'Record distribution', text: 'Close the loop with people served.' },
];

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
        <Link href="/welfare/browse" className="group mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald">
          <Icon icon={faArrowLeft} className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Back to browse
        </Link>
        <div className="card px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-muted">
            <Icon icon={faBoxOpen} className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-xl font-extrabold text-ink">
            {['accepted', 'ready_for_pickup', 'picked_up', 'completed'].includes(donation.status)
              ? 'Assigned to another organization'
              : 'This donation is no longer available'}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {['accepted', 'ready_for_pickup', 'picked_up', 'completed'].includes(donation.status)
              ? `"${donation.title}" was accepted for another verified welfare organization, so it does not appear in your Pickup Management. Only donations accepted for your organization are shown there.`
              : `"${donation.title}" is no longer open for new requests. It was ${donation.status === 'cancelled' ? 'cancelled by the donor' : 'expired after its pickup window'}.`}
          </p>
          <Button href="/welfare/browse" className="mt-5 min-h-11">
            Browse live donations
          </Button>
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
      <Link href="/welfare/browse" className="group mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald">
        <Icon icon={faArrowLeft} className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Back to browse
      </Link>

      <div className="grid gap-6 xl:grid-cols-[1.12fr_0.88fr] xl:items-start">
        <Stagger className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative aspect-[16/9] bg-emerald-50">
              <FoodImage src={shaped.imageUrl || categoryImage(shaped.category)} alt={shaped.title} sizes="(max-width: 1280px) 100vw, 720px" priority />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-forest-900/55 to-transparent" aria-hidden="true" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone="dark" className="bg-forest/90 backdrop-blur">
                  {categoryLabel(shaped.category)}
                </Badge>
                {isLive ? <StatusBadge status={shaped.status} className="shadow-soft" /> : null}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <Icon icon={faBoxOpen} className="h-3.5 w-3.5" />
                  {formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <Icon icon={faLocationDot} className="h-3.5 w-3.5" />
                  {shaped.pickupArea}, Karachi
                </span>
                {isLive ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur',
                      closingSoon ? 'bg-[#FBF3E2] text-[#96690F]' : 'bg-mint text-softemerald'
                    )}
                  >
                    <Icon icon={faClock} className="h-3.5 w-3.5" /> {timeUntil(shaped.pickupWindowEnd)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="min-w-0 font-display text-2xl font-extrabold leading-tight text-ink sm:text-[30px]">{shaped.title}</h1>
                {!isLive ? <StatusBadge status={shaped.status} /> : null}
              </div>
              <p className="mt-1.5 text-xs text-muted">Listed {relativeTime(shaped.createdAt)} · Pickup area shown approximately</p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <InfoTile icon={faBoxOpen} label="Quantity" value={formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))} />
                <InfoTile icon={faTemperatureHalf} label="Storage" value={STORAGE_MAP[shaped.storageConditions]} />
                <InfoTile icon={faLocationDot} label="Pickup area" value={`${shaped.pickupArea}, Karachi`} />
              </div>

              <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{shaped.description}</p>
              {shaped.descriptionAiGenerated ? (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-medium text-muted">
                  <Icon icon={faCircleInfo} className="h-3.5 w-3.5 text-emerald" /> Description drafted with AI and reviewed by the donor
                </p>
              ) : null}

              {shaped.specialInstructions ? (
                <div className="mt-5 rounded-2xl border border-line bg-canvas p-4">
                  <h2 className="text-sm font-bold text-ink">Handling instructions from the donor</h2>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{shaped.specialInstructions}</p>
                </div>
              ) : null}

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-4 text-sm leading-relaxed text-[#96690F]">
                <Icon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  <strong className="font-bold">Not safety-certified.</strong> {SAFETY_DISCLAIMER} Inspect the food before you accept it at handover.
                </p>
              </div>
            </div>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <SectionCard icon={faCalendarCheck} title="Timing" description="All times are Pakistan Standard Time">
              <dl className="space-y-3.5 text-sm">
                <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                  <dt className="text-muted">Prepared</dt>
                  <dd className="text-right font-semibold text-ink">{formatDateTime(shaped.preparationAt)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                  <dt className="text-muted">Pickup opens</dt>
                  <dd className="text-right font-semibold text-ink">{formatDateTime(shaped.pickupWindowStart)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Pickup closes</dt>
                  <dd className="text-right font-semibold text-ink">
                    {formatDateTime(shaped.pickupWindowEnd)}
                    {isLive ? <span className={cn('block text-xs font-bold', closingSoon ? 'text-[#96690F]' : 'text-softemerald')}>{timeUntil(shaped.pickupWindowEnd)}</span> : null}
                  </dd>
                </div>
              </dl>
            </SectionCard>

            <SectionCard icon={faUser} title="Donor" description="Shared details for this listing">
              <p className="text-sm font-bold text-ink">{shaped.donorName}</p>
              <p className="mt-0.5 text-xs text-muted">{shaped.donorType ? `${shaped.donorType} · Karachi` : 'Karachi'}</p>
              <div className="mt-4 rounded-2xl border border-line bg-soft/60 p-3.5">
                <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
                  <Icon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                  {revealed ? (
                    <span>
                      Exact pickup address: <strong className="font-semibold text-ink">{donation.pickupAddress}</strong>
                    </span>
                  ) : (
                    'The exact pickup address is shared here after the donor accepts your request.'
                  )}
                </p>
              </div>
            </SectionCard>
          </div>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-gradient-to-r from-soft/80 to-graphite px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-[17px] font-bold text-ink">Approximate pickup area</h2>
                <p className="mt-0.5 text-xs text-muted">Map circle shows the area, not the exact address</p>
              </div>
              <Badge tone="mint">
                <Icon icon={faLocationDot} className="h-3.5 w-3.5" /> {shaped.pickupArea}
              </Badge>
            </div>
            {coords ? (
              <div className="p-4">
                <LocationMap markers={[{ lat: coords.lat, lng: coords.lng, label: `${shaped.pickupArea} (approximate area)`, type: 'donation' }]} radiusKm={1.6} height={250} />
              </div>
            ) : (
              <p className="px-6 py-8 text-sm text-muted">Map preview is not available for this area.</p>
            )}
          </section>

          <SafetyPanel donation={shaped} />
          <ReportDisputeActions donationId={shaped._id} status={shaped.status} canDispute />
        </Stagger>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <section className="card overflow-hidden">
            <div className="bg-gradient-to-br from-forest to-emerald px-6 py-5 text-white">
              <p className="eyebrow !text-emerald-50">
                <Icon icon={faShieldHalved} className="h-3.5 w-3.5" /> Verified handover
              </p>
              <h2 className="mt-1.5 font-display text-xl font-extrabold text-white">Request this donation</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-white/80">
                {formatQuantity(shaped.quantity, unitLabel(shaped.quantityUnit))} · {shaped.pickupArea}
                {isLive ? ` · ${timeUntil(shaped.pickupWindowEnd)}` : ''}
              </p>
            </div>
            <div className="p-5 sm:p-6">
              {!approved ? (
                <div>
                  <div className="rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-4 text-sm leading-relaxed text-[#96690F]">
                    <p className="flex items-start gap-2.5">
                      <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
                      {org?.verificationStatus === 'rejected'
                        ? 'Your organization verification was rejected. Update your profile and resubmit it for review before requesting food.'
                        : 'Your organization is waiting for admin verification. You can request food as soon as an admin approves your profile.'}
                    </p>
                  </div>
                  <Button href="/welfare/profile" variant="outline" className="mt-4 min-h-11 w-full">
                    Open organization profile
                  </Button>
                </div>
              ) : myRequest ? (
                <div>
                  <p className="text-sm leading-relaxed text-muted">
                    Your organization sent a request for this donation. You will get a notification when the donor responds.
                  </p>
                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-soft/60 px-4 py-3">
                    <span className="text-sm font-semibold text-ink">Request status</span>
                    <StatusBadge status={myRequest.status} />
                  </div>
                  {myRequest.donorResponseNote ? (
                    <p className="mt-3 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
                      <span className="font-semibold text-ink">Donor note: </span>
                      {myRequest.donorResponseNote}
                    </p>
                  ) : null}
                  <Button href={myRequest.status === 'approved' ? '/welfare/accepted' : '/welfare/requests'} className="mt-4 min-h-11 w-full">
                    {myRequest.status === 'approved' ? 'Open accepted donations' : 'View my requests'}
                  </Button>
                </div>
              ) : !isLive ? (
                <p className="rounded-2xl border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">
                  This donation is no longer open for new requests.
                </p>
              ) : (
                <div>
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
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-[15px] font-bold text-ink">How requesting works</h2>
            <ol className="mt-4 space-y-4">
              {REQUEST_STEPS.map((step, index) => (
                <li key={step.title} className="relative flex gap-3.5">
                  {index < REQUEST_STEPS.length - 1 ? (
                    <span className="absolute left-[17px] top-10 h-[calc(100%-28px)] w-px bg-line" aria-hidden="true" />
                  ) : null}
                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-softemerald">
                    <Icon icon={step.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 pb-1">
                    <p className="text-sm font-bold text-ink">
                      <span className="num mr-1.5 text-emerald">{index + 1}.</span>
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-canvas px-3.5 py-3 text-[12px] leading-relaxed text-muted">
              <Icon icon={faQrcode} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
              Pickup verification uses a one-time 6-digit code or QR token from the donor. Each code works once.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
