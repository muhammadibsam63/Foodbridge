'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  HandHeart,
  PieChart,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, categoryLabel } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { PageLoader, StatSkeleton } from '@/components/ui/Skeleton';
import { DonationTrendChart } from '@/components/charts/Charts';

function VerificationBanner({ org }) {
  if (org.verificationStatus === 'approved') return null;
  const rejected = org.verificationStatus === 'rejected';
  return (
    <div className={`mb-6 rounded-2xl border p-5 ${rejected ? 'border-[#F7CCCC] bg-[#FDECEC]' : 'border-[#F6E3B4] bg-[#FDF8EA]'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${rejected ? 'bg-white text-[#B42E2E]' : 'bg-white text-[#8A5A00]'}`}>
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className={`text-[15px] font-bold ${rejected ? 'text-[#8F2626]' : 'text-[#6f4a00]'}`}>
              {rejected ? 'Your organization verification was not approved' : 'Your organization is waiting for admin verification'}
            </h2>
            <p className={`mt-1 text-sm leading-relaxed ${rejected ? 'text-[#8F2626]/85' : 'text-[#7a5200]/90'}`}>
              {rejected
                ? `${org.verificationNote ? `Admin note: ${org.verificationNote} ` : ''}Update your profile and resubmit it for review.`
                : 'You can explore the platform now. Browsing and requesting donations opens as soon as an admin approves your organization.'}
            </p>
          </div>
        </div>
        <Button href="/welfare/profile" variant={rejected ? 'danger' : 'outline'} size="sm" className="shrink-0">
          {rejected ? 'Update and resubmit' : 'View organization profile'}
        </Button>
      </div>
    </div>
  );
}

export default function WelfareOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/welfare/summary');

  if (loading) {
    return (
      <div>
        <PageHeader title="Overview" description="Your organization's requests, pickups and recommended donations." />
        <StatSkeleton count={4} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="card h-[340px] p-6"><div className="skeleton h-full w-full" /></div>
          <div className="card h-[340px] p-6"><div className="skeleton h-full w-full" /></div>
        </div>
      </div>
    );
  }

  if (error || !data?.organization) {
    return (
      <div>
        <PageHeader title="Overview" />
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error || 'Organization profile not found.'}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      </div>
    );
  }

  const org = data.organization;
  const stats = data.stats;
  const monthly = data.monthly || [];
  const recommendations = data.recommendations || [];
  const recentRequests = data.recentRequests || [];
  const hasTrend = monthly.some((m) => m.requests > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Organization workspace"
        title={org.orgName}
        description={`${org.area}, Karachi · Daily capacity ${org.capacityPerDay} meals · ${org.foodTypes.length} food types handled`}
      >
        {org.verificationStatus === 'approved' ? (
          <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified organization</Badge>
        ) : (
          <Badge tone={org.verificationStatus === 'rejected' ? 'red' : 'amber'}>{org.verificationStatus === 'rejected' ? 'Verification rejected' : 'Verification pending'}</Badge>
        )}
        <Button href="/welfare/browse">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Browse Available Food
        </Button>
      </PageHeader>

      <VerificationBanner org={org} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total requested donations" value={stats.totalRequests} icon={ClipboardList} hint="Requests sent to donors" href="/welfare/requests" />
        <StatCard label="Pending requests" value={stats.pendingRequests} icon={Clock} tone={stats.pendingRequests > 0 ? 'amber' : 'mint'} hint="Waiting for donor approval" href="/welfare/requests" />
        <StatCard label="Approved requests" value={stats.approvedRequests} icon={HandHeart} tone="white" hint="Accepted pickups in progress" href="/welfare/accepted" />
        <StatCard label="Completed pickups" value={stats.completedPickups} icon={CheckCircle2} tone="forest" hint="Verified pickups with distribution recorded" href="/welfare/distribution" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <TrendingUp className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Request activity
              </h2>
              <p className="mt-0.5 text-xs text-muted">Requests sent and completed pickups, last 6 months</p>
            </div>
            <Link href="/welfare/requests" className="text-[13px] font-semibold text-emerald hover:text-forest">View requests</Link>
          </div>
          {hasTrend ? (
            <div className="mt-4">
              <DonationTrendChart data={monthly} height={280} listedKey="requests" listedName="Requests" secondaryKey="completed" secondaryName="Completed" />
            </div>
          ) : (
            <EmptyState className="mt-5 border-0 bg-canvas" icon={TrendingUp} title="No request activity yet" description="Your request trend appears after your organization sends its first request." />
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Sparkles className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Recommended for you
            </h2>
            <Link href="/welfare/browse" className="text-[13px] font-semibold text-emerald hover:text-forest">Browse all</Link>
          </div>
          <p className="mt-0.5 text-xs text-muted">Ranked by distance from {org.area}, urgency, your food types and capacity</p>

          {org.verificationStatus !== 'approved' ? (
            <p className="mt-4 rounded-xl border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">
              Recommendations unlock after an admin verifies your organization.
            </p>
          ) : recommendations.length === 0 ? (
            <EmptyState className="mt-4 border-0 bg-canvas" icon={PieChart} title="No live donations right now" description="New donations from Karachi donors will appear here." />
          ) : (
            <ul className="mt-4 space-y-3">
              {recommendations.map((rec) => (
                <li key={rec.donation._id}>
                  <Link href={`/welfare/browse/${rec.donation._id}`} className="group flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-emerald/40 hover:bg-canvas">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                      <FoodImage src={rec.donation.imageUrl || categoryImage(rec.donation.category)} alt={rec.donation.title} sizes="56px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink group-hover:text-forest">{rec.donation.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {formatQuantity(rec.donation.quantity, rec.donation.quantityUnit)} · {rec.donation.pickupArea}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-muted">{rec.reasons.join(' · ')}</span>
                    </span>
                    <span className="num shrink-0 rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-forest">{rec.score}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-bold text-ink">Recent requests</h2>
          <Link href="/welfare/requests" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald hover:text-forest">
            View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        {recentRequests.length ? (
          <ul className="divide-y divide-line">
            {recentRequests.map((r) => (
              <li key={r._id} className="flex items-center gap-4 px-5 py-3.5">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                  <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="48px" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{r.donation?.title || 'Donation'}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatQuantity(r.requestedQuantity, r.donation?.quantityUnit || '')} · {categoryLabel(r.donation?.category || 'other')} · {r.donation?.pickupArea || 'Karachi'} · {relativeTime(r.createdAt)}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-ink">No requests yet</p>
            <p className="mt-1 text-xs text-muted">Browse live food donations and send your first request.</p>
            <Button href="/welfare/browse" variant="outline" size="sm" className="mt-4">Browse available food</Button>
          </div>
        )}
      </section>
    </div>
  );
}
