'use client';

import Link from 'next/link';
import {
  faArrowTrendUp,
  faBoxOpen,
  faChartPie,
  faCircleCheck,
  faClock,
  faHandHoldingHeart,
  faInbox,
  faListCheck,
  faPlus,
  faQrcode,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import GamificationPanel from '@/components/dashboard/GamificationPanel';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { AlertBanner, ErrorCard, QuickAction, SectionCard, ViewAllLink } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { StatSkeleton } from '@/components/ui/Skeleton';
import FoodImage from '@/components/ui/FoodImage';
import { CategoryDonut, DonationTrendChart } from '@/components/charts/Charts';

export default function DonorOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/donor/summary');

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Donor workspace" title="Welcome back" description="Track your food donations, requests and pickup activity in one place." />
        <StatSkeleton count={4} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="card h-[360px] p-6">
            <div className="skeleton h-full w-full" />
          </div>
          <div className="card h-[360px] p-6">
            <div className="skeleton h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.stats) {
    return (
      <div>
        <PageHeader eyebrow="Donor workspace" title="Welcome back" />
        <ErrorCard message={error || 'Your donor summary could not be loaded.'} onRetry={() => reload()} />
      </div>
    );
  }

  const stats = data.stats;
  const monthly = data.monthly || [];
  const categoryData = (data.categories || []).map((c) => ({ name: c.label, value: c.count }));
  const hasMonthly = monthly.some((m) => m.donations > 0);
  const recentDonations = data.recentDonations || [];

  return (
    <div>
      <PageHeader
        eyebrow="Donor workspace"
        title="Welcome back"
        description="Track your food donations, pending requests and completed pickups in one place. Every listing here is real activity from your account."
      >
        <Button href="/donor/donations/new" size="lg" className="min-h-12">
          <Icon icon={faPlus} className="h-4 w-4" />
          Add Food Donation
        </Button>
      </PageHeader>

      {stats.pendingRequests > 0 ? (
        <AlertBanner
          className="mb-6"
          tone="amber"
          icon={faInbox}
          title={`${stats.pendingRequests} request${stats.pendingRequests === 1 ? '' : 's'} waiting for your decision`}
          action={
            <Button href="/donor/requests" size="sm" className="min-h-10">
              Review requests
            </Button>
          }
        >
          Welfare organizations asked for your food. Accepting one request closes the others for that donation.
        </AlertBanner>
      ) : null}

      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total donations" value={stats.totalDonations} icon={faBoxOpen} hint={`${stats.draftDonations} saved as draft`} href="/donor/donations" />
        <StatCard label="Active donations" value={stats.activeDonations} icon={faUtensils} tone="white" hint="Open, accepted or awaiting distribution" href="/donor/donations" />
        <StatCard label="Completed donations" value={stats.completedDonations} icon={faCircleCheck} tone="forest" hint="Verified pickups with recorded distribution" href="/donor/history" />
        <StatCard
          label="Pending requests"
          value={stats.pendingRequests}
          icon={faInbox}
          tone={stats.pendingRequests > 0 ? 'amber' : 'mint'}
          hint={stats.pendingRequests > 0 ? 'Organizations are waiting for your decision' : 'No requests need your attention'}
          href="/donor/requests"
        />
      </Stagger>

      <GamificationPanel data={data} title="Your recognition" className="mt-5" />

      <Stagger className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" stagger={0.05}>
        <QuickAction href="/donor/donations/new" icon={faHandHoldingHeart} title="Add a donation" description="List surplus food in minutes" tone="forest" />
        <QuickAction href="/donor/requests" icon={faInbox} title="Incoming requests" description={stats.pendingRequests > 0 ? `${stats.pendingRequests} waiting for you` : 'Review organization requests'} tone={stats.pendingRequests > 0 ? 'amber' : 'mint'} />
        <QuickAction href="/donor/pickups" icon={faQrcode} title="Pickup status" description="Mark ready and show your code" />
        <QuickAction href="/donor/history" icon={faListCheck} title="Donation history" description="Completed and closed listings" tone="white" />
      </Stagger>

      {stats.totalDonations === 0 ? (
        <EmptyState
          className="mt-6"
          icon={faUtensils}
          title="You have not listed any food yet"
          description="When you have surplus food, create a donation with the quantity, preparation time and pickup window. Verified welfare organizations can then request it."
          action={
            <Button href="/donor/donations/new" size="lg" className="min-h-12">
              <Icon icon={faPlus} className="h-4 w-4" />
              Create your first donation
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <SectionCard
              icon={faArrowTrendUp}
              title="Donation performance"
              description="Donations you listed and completed, last 6 months"
              action={<ViewAllLink href="/donor/history" label="View history" />}
            >
              {hasMonthly ? (
                <DonationTrendChart data={monthly} height={290} listedName="Listed" secondaryName="Completed" />
              ) : (
                <EmptyState className="border-0 bg-canvas" icon={faArrowTrendUp} title="No monthly data yet" description="Performance appears after your first donation is listed." />
              )}
            </SectionCard>

            <SectionCard icon={faChartPie} title="Your food categories" description="What you donate most">
              {categoryData.length ? (
                <CategoryDonut data={categoryData} height={290} />
              ) : (
                <EmptyState className="border-0 bg-canvas" icon={faChartPie} title="No categories yet" description="Publish a donation to see your category mix." />
              )}
            </SectionCard>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
            <SectionCard title="Recent donations" description="Your latest listings and their status" action={<ViewAllLink href="/donor/donations" />} bodyClassName="p-0 sm:p-0">
              {recentDonations.length ? (
                <ul className="divide-y divide-line">
                  {recentDonations.map((d) => (
                    <li key={d._id}>
                      <Link href={`/donor/donations/${d._id}`} className="group flex min-h-[72px] items-center gap-4 px-5 py-3.5 transition hover:bg-soft/70 sm:px-6">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                          <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="48px" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink group-hover:text-softemerald">{d.title}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted">
                            {formatQuantity(d.quantity, d.quantityUnit)} · {d.pickupArea}
                            {d.pendingRequestsCount > 0 ? ` · ${d.pendingRequestsCount} pending request${d.pendingRequestsCount === 1 ? '' : 's'}` : ''}
                          </span>
                        </span>
                        {d.pendingRequestsCount > 0 ? (
                          <span className="num hidden shrink-0 rounded-full bg-[#FBF3E2] px-2.5 py-1 text-[11px] font-bold text-[#96690F] sm:inline">
                            {d.pendingRequestsCount} waiting
                          </span>
                        ) : null}
                        <StatusBadge status={d.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-6 py-10 text-center text-sm text-muted">No recent donations.</p>
              )}
            </SectionCard>

            <SectionCard icon={faClock} title="Recent activity" description="Latest actions on your account" bodyClassName="p-0 sm:p-0">
              {data.recentActivity?.length ? (
                <ol className="relative divide-y divide-line">
                  {data.recentActivity.map((item) => (
                    <li key={item._id} className="flex items-start gap-3.5 px-5 py-3.5 sm:px-6">
                      <span className="relative mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint text-softemerald">
                        <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-snug text-ink">{item.description}</p>
                        <p className="mt-1 text-[11px] text-muted">{relativeTime(item.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="px-6 py-10 text-center text-sm leading-relaxed text-muted">
                  Activity appears here as you list and manage donations.
                </p>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}
