'use client';

import Link from 'next/link';
import {
  faArrowTrendUp,
  faBookOpen,
  faBoxOpen,
  faCircleCheck,
  faClipboardList,
  faClock,
  faHandHoldingHeart,
  faLocationDot,
  faQrcode,
  faShieldHalved,
  faTruckFast,
  faUsers,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, categoryLabel } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import GamificationPanel from '@/components/dashboard/GamificationPanel';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { AlertBanner, ErrorCard, QuickAction, SectionCard, ViewAllLink } from '@/components/dashboard/blocks';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { StatSkeleton } from '@/components/ui/Skeleton';
import { DonationTrendChart } from '@/components/charts/Charts';

function VerificationBanner({ org }) {
  if (org.verificationStatus === 'approved') return null;
  const rejected = org.verificationStatus === 'rejected';
  return (
    <AlertBanner
      className="mb-6"
      tone={rejected ? 'red' : 'amber'}
      icon={faShieldHalved}
      title={rejected ? 'Your organization verification was not approved' : 'Your organization is waiting for admin verification'}
      action={
        <Button href="/welfare/profile" variant={rejected ? 'danger' : 'outline'} size="sm" className="min-h-10">
          {rejected ? 'Update and resubmit' : 'View organization profile'}
        </Button>
      }
    >
      {rejected
        ? `${org.verificationNote ? `Admin note: ${org.verificationNote} ` : ''}Update your profile and resubmit it for review.`
        : 'You can explore the platform now. Browsing and requesting donations opens as soon as an admin approves your organization.'}
    </AlertBanner>
  );
}

export default function WelfareOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/welfare/summary');

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Organization workspace" title="Overview" description="Your organization's requests, pickups and recommended donations." />
        <StatSkeleton count={4} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="card h-[340px] p-6">
            <div className="skeleton h-full w-full" />
          </div>
          <div className="card h-[340px] p-6">
            <div className="skeleton h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.organization) {
    return (
      <div>
        <PageHeader eyebrow="Organization workspace" title="Overview" />
        <ErrorCard message={error || 'Organization profile not found.'} onRetry={() => reload()} />
      </div>
    );
  }

  const org = data.organization;
  const stats = data.stats;
  const monthly = data.monthly || [];
  const recommendations = data.recommendations || [];
  const recentRequests = data.recentRequests || [];
  const hasTrend = monthly.some((m) => m.requests > 0);
  const approved = org.verificationStatus === 'approved';

  return (
    <div>
      <PageHeader
        eyebrow="Organization workspace"
        title={org.orgName}
        description={`${org.area}, Karachi · Daily capacity ${org.capacityPerDay} meals · ${org.foodTypes.length} food types handled`}
      >
        {approved ? (
          <Badge tone="green">
            <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Verified organization
          </Badge>
        ) : (
          <Badge tone={org.verificationStatus === 'rejected' ? 'red' : 'amber'}>
            {org.verificationStatus === 'rejected' ? 'Verification rejected' : 'Verification pending'}
          </Badge>
        )}
        <Button href="/welfare/browse" size="lg" className="min-h-12">
          <Icon icon={faBookOpen} className="h-4 w-4" />
          Browse Available Food
        </Button>
      </PageHeader>

      <VerificationBanner org={org} />

      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total requested donations" value={stats.totalRequests} icon={faClipboardList} hint="Requests sent to donors" href="/welfare/requests" />
        <StatCard label="Pending requests" value={stats.pendingRequests} icon={faClock} tone={stats.pendingRequests > 0 ? 'amber' : 'mint'} hint="Waiting for donor approval" href="/welfare/requests" />
        <StatCard label="Approved requests" value={stats.approvedRequests} icon={faHandHoldingHeart} tone="white" hint="Accepted pickups in progress" href="/welfare/accepted" />
        <StatCard label="Completed pickups" value={stats.completedPickups} icon={faCircleCheck} tone="forest" hint="Verified pickups with distribution recorded" href="/welfare/distribution" />
      </Stagger>
      <GamificationPanel data={data} title="Organization recognition" className="mt-5" />

      <Stagger className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" stagger={0.05}>
        <QuickAction href="/welfare/browse" icon={faBookOpen} title="Browse available food" description={approved ? 'Live donations near you' : 'Opens fully after verification'} tone="forest" />
        <QuickAction href="/welfare/accepted" icon={faHandHoldingHeart} title="Accepted donations" description="Addresses and donor contacts" />
        <QuickAction href="/welfare/verify" icon={faQrcode} title="Verify a pickup" description="Enter the donor code or scan QR" />
        <QuickAction href="/welfare/distribution" icon={faUsers} title="Distribution history" description="Record people served" tone="white" />
      </Stagger>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <SectionCard
          icon={faArrowTrendUp}
          title="Request activity"
          description="Requests sent and completed pickups, last 6 months"
          action={<ViewAllLink href="/welfare/requests" label="View requests" />}
        >
          {hasTrend ? (
            <DonationTrendChart data={monthly} height={280} listedKey="requests" listedName="Requests" secondaryKey="completed" secondaryName="Completed" />
          ) : (
            <EmptyState
              className="border-0 bg-canvas"
              icon={faArrowTrendUp}
              title="No request activity yet"
              description="Your request trend appears after your organization sends its first request."
              action={
                <Button href="/welfare/browse" variant="outline" size="sm" className="min-h-10">
                  Browse available food
                </Button>
              }
            />
          )}
        </SectionCard>

        <SectionCard
          icon={faWandMagicSparkles}
          title="Recommended for you"
          description={`Ranked by distance from ${org.area}, urgency, your food types and capacity`}
          action={<ViewAllLink href="/welfare/browse" label="Browse all" />}
        >
          {!approved ? (
            <div className="rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-4 text-sm leading-relaxed text-[#96690F]">
              <p className="flex items-start gap-2.5">
                <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
                Recommendations unlock after an admin verifies your organization.
              </p>
              <Button href="/welfare/profile" variant="outline" size="sm" className="mt-3 min-h-10">
                Open organization profile
              </Button>
            </div>
          ) : recommendations.length === 0 ? (
            <EmptyState className="border-0 bg-canvas" icon={faBoxOpen} title="No live donations right now" description="New donations from Karachi donors will appear here." />
          ) : (
            <Stagger className="space-y-3" stagger={0.05}>
              {recommendations.map((rec) => (
                <Link
                  key={rec.donation._id}
                  href={`/welfare/browse/${rec.donation._id}`}
                  className="group flex min-h-[76px] items-center gap-3.5 rounded-2xl border border-line p-3 transition hover:-translate-y-0.5 hover:border-emerald/40 hover:bg-soft/60 hover:shadow-lift"
                >
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                    <FoodImage src={rec.donation.imageUrl || categoryImage(rec.donation.category)} alt={rec.donation.title} sizes="56px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink group-hover:text-softemerald">{rec.donation.title}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                      {formatQuantity(rec.donation.quantity, rec.donation.quantityUnit)} ·
                      <Icon icon={faLocationDot} className="h-3 w-3 text-emerald" />
                      {rec.donation.pickupArea}
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-muted">{rec.reasons.join(' · ')}</span>
                  </span>
                  <span className="num shrink-0 rounded-full bg-mint px-2.5 py-1 text-[11px] font-extrabold text-softemerald" title="Match score">
                    {rec.score}
                  </span>
                </Link>
              ))}
            </Stagger>
          )}
        </SectionCard>
      </div>

      <SectionCard className="mt-5" title="Recent requests" description="Your latest requests and their status" action={<ViewAllLink href="/welfare/requests" />} bodyClassName="p-0 sm:p-0">
        {recentRequests.length ? (
          <ul className="divide-y divide-line">
            {recentRequests.map((r) => (
              <li key={r._id} className="flex min-h-[72px] items-center gap-4 px-5 py-3.5 transition hover:bg-soft/60 sm:px-6">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                  <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="48px" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{r.donation?.title || 'Donation'}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {formatQuantity(r.requestedQuantity, r.donation?.quantityUnit || '')} · {categoryLabel(r.donation?.category || 'other')} ·{' '}
                    {r.donation?.pickupArea || 'Karachi'} · {relativeTime(r.createdAt)}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-softemerald">
              <Icon icon={faTruckFast} className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-bold text-ink">No requests yet</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Browse live food donations and send your first request.</p>
            <Button href="/welfare/browse" variant="outline" size="sm" className="mt-4 min-h-10">
              Browse available food
            </Button>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
