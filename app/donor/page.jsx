'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  Package,
  PieChart,
  PlusCircle,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { PageLoader, StatSkeleton } from '@/components/ui/Skeleton';
import FoodImage from '@/components/ui/FoodImage';
import { CategoryDonut, DonationTrendChart } from '@/components/charts/Charts';

export default function DonorOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/donor/summary');

  if (loading) {
    return (
      <div>
        <PageHeader title="Overview" description="Track your food donations, requests and pickup activity in one place." />
        <StatSkeleton count={4} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="card h-[360px] p-6"><div className="skeleton h-full w-full" /></div>
          <div className="card h-[360px] p-6"><div className="skeleton h-full w-full" /></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Overview" />
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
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
        title="Welcome back to your donor overview"
        description="Track your food donations, pending requests and completed pickups in one place."
      >
        <Button href="/donor/donations/new">
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add Food Donation
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total donations" value={stats.totalDonations} icon={Package} hint={`${stats.draftDonations} saved as draft`} href="/donor/donations" />
        <StatCard label="Active donations" value={stats.activeDonations} icon={UtensilsCrossed} tone="white" hint="Open, accepted or awaiting distribution" href="/donor/donations" />
        <StatCard label="Completed donations" value={stats.completedDonations} icon={CheckCircle2} tone="forest" hint="Verified pickups with recorded distribution" href="/donor/history" />
        <StatCard label="Pending requests" value={stats.pendingRequests} icon={Inbox} tone={stats.pendingRequests > 0 ? 'amber' : 'mint'} hint={stats.pendingRequests > 0 ? 'Organizations are waiting for your decision' : 'No requests need your attention'} href="/donor/requests" />
      </div>

      {stats.totalDonations === 0 ? (
        <EmptyState
          className="mt-6"
          icon={UtensilsCrossed}
          title="You have not listed any food yet"
          description="When you have surplus food, create a donation with the quantity, preparation time and pickup window. Verified welfare organizations can then request it."
          action={
            <Button href="/donor/donations/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create your first donation
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <section className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                    <TrendingUp className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                    Donation performance
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">Donations you listed and completed, last 6 months</p>
                </div>
                <Link href="/donor/history" className="text-[13px] font-semibold text-emerald hover:text-forest">View history</Link>
              </div>
              {hasMonthly ? (
                <div className="mt-4">
                  <DonationTrendChart data={monthly} height={290} listedName="Listed" secondaryName="Completed" />
                </div>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={TrendingUp} title="No monthly data yet" description="Performance appears after your first donation is listed." />
              )}
            </section>

            <section className="card p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <PieChart className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Your food categories
              </h2>
              <p className="mt-0.5 text-xs text-muted">What you donate most</p>
              {categoryData.length ? (
                <div className="mt-3">
                  <CategoryDonut data={categoryData} height={290} />
                </div>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={PieChart} title="No categories yet" description="Publish a donation to see your category mix." />
              )}
            </section>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-bold text-ink">Recent donations</h2>
                <Link href="/donor/donations" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald hover:text-forest">
                  View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              {recentDonations.length ? (
                <ul className="divide-y divide-line">
                  {recentDonations.map((d) => (
                    <li key={d._id}>
                      <Link href={`/donor/donations/${d._id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-canvas">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                          <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="48px" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{d.title}</span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {formatQuantity(d.quantity, d.quantityUnit)} · {d.pickupArea}
                            {d.pendingRequestsCount > 0 ? ` · ${d.pendingRequestsCount} pending request${d.pendingRequestsCount === 1 ? '' : 's'}` : ''}
                          </span>
                        </span>
                        <StatusBadge status={d.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-muted">No recent donations.</p>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <Activity className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                  Recent activity
                </h2>
              </div>
              {data.recentActivity?.length ? (
                <ul className="divide-y divide-line">
                  {data.recentActivity.map((item) => (
                    <li key={item._id} className="flex items-start gap-3 px-5 py-3.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-snug text-ink">{item.description}</p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {relativeTime(item.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-muted">Activity appears here as you list and manage donations.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
