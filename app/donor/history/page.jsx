'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { History } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';

const TABS = [
  { value: '', label: 'All closed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' },
];

export default function DonationHistoryPage() {
  const [tab, setTab] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [tab]);

  const params = new URLSearchParams({ view: 'history', page: String(page), limit: '8' });
  if (tab) params.set('status', tab);
  const { data, loading, error, reload } = useFetch(`/api/donor/donations?${params.toString()}`);
  const donations = data?.donations || [];

  return (
    <div>
      <PageHeader
        eyebrow="History"
        title="Donation history"
        description="Completed, cancelled, expired and rejected donations, kept for your records and impact reporting."
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-5 w-full sm:w-fit" />

      {loading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : donations.length === 0 ? (
        <EmptyState
          icon={History}
          title="No closed donations yet"
          description="Completed, cancelled, expired and rejected donations appear here after they leave the active workflow."
          action={<Button href="/donor/donations" variant="outline">View active donations</Button>}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <ul className="divide-y divide-line">
              {donations.map((d) => (
                <li key={d._id}>
                  <Link href={`/donor/donations/${d._id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-canvas">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                      <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="48px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{d.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {formatQuantity(d.quantity, d.quantityUnit)} · {d.pickupArea} ·{' '}
                        {d.completedAt
                          ? `Completed ${formatShortDateTime(d.completedAt)}`
                          : d.cancelledAt
                            ? `Cancelled ${relativeTime(d.cancelledAt)}`
                            : d.expiredAt
                              ? `Expired ${relativeTime(d.expiredAt)}`
                              : `Listed ${relativeTime(d.createdAt)}`}
                      </span>
                    </span>
                    <StatusBadge status={d.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {data?.pagination ? <Pagination className="mt-6" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
        </>
      )}
    </div>
  );
}
