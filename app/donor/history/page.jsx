'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { faArrowRight, faClockRotateLeft, faPlus } from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, categoryLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { DataTable } from '@/components/ui/primitives';
import { TableSkeleton } from '@/components/ui/Skeleton';

const TABS = [
  { value: '', label: 'All closed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' },
];

function closedLabel(d) {
  if (d.completedAt) return `Completed ${formatShortDateTime(d.completedAt)}`;
  if (d.cancelledAt) return `Cancelled ${relativeTime(d.cancelledAt)}`;
  if (d.expiredAt) return `Expired ${relativeTime(d.expiredAt)}`;
  return `Listed ${relativeTime(d.createdAt)}`;
}

export default function DonationHistoryPage() {
  const [tab, setTab] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [tab]);

  const params = new URLSearchParams({ view: 'history', page: String(page), limit: '10' });
  if (tab) params.set('status', tab);
  const { data, loading, error, reload } = useFetch(`/api/donor/donations?${params.toString()}`);
  const donations = data?.donations || [];

  return (
    <div>
      <PageHeader
        eyebrow="History"
        title="Donation history"
        description="Completed, cancelled, expired and rejected donations, kept for your records and impact reporting."
      >
        <Button href="/donor/donations/new" variant="outline" className="min-h-11">
          <Icon icon={faPlus} className="h-4 w-4" />
          New donation
        </Button>
      </PageHeader>

      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-5 w-full sm:w-fit" />

      {loading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : donations.length === 0 ? (
        <EmptyState
          icon={faClockRotateLeft}
          title={tab ? `No ${tab} donations` : 'No closed donations yet'}
          description="Completed, cancelled, expired and rejected donations appear here after they leave the active workflow."
          action={
            <Button href="/donor/donations" variant="outline">
              View active donations
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            <span className="num font-semibold text-ink">{data.pagination?.total ?? donations.length}</span> closed{' '}
            {(data.pagination?.total ?? donations.length) === 1 ? 'donation' : 'donations'}
          </p>

          {/* Desktop table */}
          <div className="hidden md:block">
            <DataTable
              minWidth="760px"
              rows={donations}
              rowKey={(d) => d._id}
              columns={[
                {
                  key: 'donation',
                  label: 'Donation',
                  render: (d) => (
                    <Link href={`/donor/donations/${d._id}`} className="group flex min-w-0 items-center gap-3.5">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                        <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="44px" />
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[320px] truncate font-semibold text-ink group-hover:text-softemerald">{d.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">{categoryLabel(d.category)}</span>
                      </span>
                    </Link>
                  ),
                },
                {
                  key: 'quantity',
                  label: 'Quantity',
                  render: (d) => <span className="num font-medium text-ink">{formatQuantity(d.quantity, d.quantityUnit)}</span>,
                },
                { key: 'area', label: 'Pickup area', render: (d) => <span className="text-ink/85">{d.pickupArea}</span> },
                { key: 'closed', label: 'Closed', render: (d) => <span className="whitespace-nowrap text-muted">{closedLabel(d)}</span> },
                { key: 'status', label: 'Status', render: (d) => <StatusBadge status={d.status} /> },
                {
                  key: 'open',
                  label: '',
                  align: 'right',
                  render: (d) => (
                    <Link
                      href={`/donor/donations/${d._id}`}
                      aria-label={`View ${d.title}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-graphite text-muted transition hover:border-emerald/40 hover:text-softemerald"
                    >
                      <Icon icon={faArrowRight} className="h-4 w-4" />
                    </Link>
                  ),
                },
              ]}
            />
          </div>

          {/* Mobile cards */}
          <Stagger depKey={`${tab}-${page}`} className="space-y-3 md:hidden" stagger={0.04}>
            {donations.map((d) => (
              <Link key={d._id} href={`/donor/donations/${d._id}`} className="card card-hover flex min-h-[76px] items-center gap-3.5 p-4">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                  <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="48px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{d.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    {formatQuantity(d.quantity, d.quantityUnit)} · {d.pickupArea} · {closedLabel(d)}
                  </span>
                </span>
                <StatusBadge status={d.status} />
              </Link>
            ))}
          </Stagger>

          {data?.pagination ? (
            <Pagination className="mt-6" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
          ) : null}
        </>
      )}
    </div>
  );
}
