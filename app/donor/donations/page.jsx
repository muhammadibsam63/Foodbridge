'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { faInbox, faPlus, faUtensils, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { CATEGORIES } from '@/lib/constants';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard } from '@/components/dashboard/blocks';
import DonationCard from '@/components/public/DonationCard';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { FilterBar, SearchBar, Select } from '@/components/ui/primitives';
import { CardsSkeleton } from '@/components/ui/Skeleton';

const STATUS_TABS = [
  { value: '', label: 'All active' },
  { value: 'draft', label: 'Draft' },
  { value: 'available', label: 'Available' },
  { value: 'requested', label: 'Requested' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'ready_for_pickup', label: 'Ready for pickup' },
  { value: 'picked_up', label: 'Picked up' },
];

function MyDonationsInner() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const debouncedQ = useDebouncedValue(q, 350);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, status, category]);

  const urlQ = searchParams.get('q') || '';
  useEffect(() => {
    setQ(urlQ);
  }, [urlQ]);

  const params = new URLSearchParams({ view: 'active', page: String(page), limit: '9' });
  if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
  if (status) params.set('status', status);
  if (category) params.set('category', category);

  const { data, loading, error, reload } = useFetch(`/api/donor/donations?${params.toString()}`);
  const donations = data?.donations || [];
  const hasFilters = Boolean(debouncedQ.trim() || status || category);

  function clearFilters() {
    setQ('');
    setStatus('');
    setCategory('');
  }

  return (
    <div>
      <PageHeader
        eyebrow="My donations"
        title="My donations"
        description="All donations that are still in progress: drafts, live listings, accepted pickups and pickups waiting for distribution."
      >
        <Button href="/donor/donations/new" size="lg" className="min-h-12">
          <Icon icon={faPlus} className="h-4 w-4" />
          Add Food Donation
        </Button>
      </PageHeader>

      <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} className="mb-4 w-full" />

      <FilterBar className="mb-5">
        <div className="min-w-0 flex-1">
          <span className="field-label">Search</span>
          <SearchBar value={q} onChange={setQ} placeholder="Search by title, area or description…" label="Search my donations" />
        </div>
        <div className="w-full sm:w-56">
          <Select id="my-category" label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>
        {hasFilters ? (
          <Button variant="ghost" size="sm" className="min-h-11" onClick={clearFilters}>
            <Icon icon={faXmark} className="h-4 w-4" />
            Clear filters
          </Button>
        ) : null}
      </FilterBar>

      {loading ? (
        <CardsSkeleton count={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : donations.length === 0 ? (
        <EmptyState
          icon={faUtensils}
          title={hasFilters ? 'No donations match your filters' : 'No active donations'}
          description={
            hasFilters
              ? 'Try a different search, status or category, or clear the filters.'
              : 'Create a donation to offer surplus food to verified welfare organizations. Completed and cancelled donations are in Donation History.'
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button href="/donor/donations/new">
                <Icon icon={faPlus} className="h-4 w-4" />
                Add Food Donation
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            <span className="num font-semibold text-ink">{data.pagination.total}</span>{' '}
            {data.pagination.total === 1 ? 'donation' : 'donations'}
            {status ? ` · ${STATUS_TABS.find((t) => t.value === status)?.label}` : ''}
          </p>
          <Stagger depKey={`${page}-${status}-${category}-${debouncedQ}`} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {donations.map((donation) => (
              <div key={donation._id} className="flex flex-col">
                <DonationCard donation={donation} href={`/donor/donations/${donation._id}`} />
                {donation.pendingRequestsCount > 0 ? (
                  <Link
                    href="/donor/requests"
                    className="mt-2 flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#A9DCC2] bg-[#FBF3E2] px-3.5 py-2 text-center text-xs font-semibold text-[#96690F] transition hover:bg-[#FBF3E2]"
                  >
                    <Icon icon={faInbox} className="h-3.5 w-3.5" />
                    {donation.pendingRequestsCount} pending request{donation.pendingRequestsCount === 1 ? '' : 's'} waiting for your decision
                  </Link>
                ) : null}
              </div>
            ))}
          </Stagger>
          {data.pagination ? (
            <Pagination className="mt-8" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
          ) : null}
        </>
      )}
    </div>
  );
}


export default function MyDonationsPage() {
  return (
    <Suspense fallback={null}>
      <MyDonationsInner />
    </Suspense>
  );
}
