'use client';

import { useEffect, useState } from 'react';
import { PlusCircle, Search, UtensilsCrossed } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { CATEGORIES } from '@/lib/constants';
import PageHeader from '@/components/dashboard/PageHeader';
import DonationCard from '@/components/public/DonationCard';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { CardsSkeleton } from '@/components/ui/Skeleton';

const STATUS_OPTIONS = [
  { value: '', label: 'All active statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'available', label: 'Available' },
  { value: 'requested', label: 'Requested' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'ready_for_pickup', label: 'Ready for pickup' },
  { value: 'picked_up', label: 'Picked up' },
];

export default function MyDonationsPage() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 350);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, status, category]);

  const params = new URLSearchParams({ view: 'active', page: String(page), limit: '6' });
  if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
  if (status) params.set('status', status);
  if (category) params.set('category', category);

  const { data, loading, error, reload } = useFetch(`/api/donor/donations?${params.toString()}`);
  const donations = data?.donations || [];
  const hasFilters = Boolean(debouncedQ.trim() || status || category);

  return (
    <div>
      <PageHeader
        eyebrow="My donations"
        title="My donations"
        description="All donations that are still in progress: drafts, live listings, accepted pickups and pickups waiting for distribution."
      >
        <Button href="/donor/donations/new">
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add Food Donation
        </Button>
      </PageHeader>

      <div className="card mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <div className="flex-1">
          <label htmlFor="my-search" className="field-label">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input id="my-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, area or description…" className="field-input pl-9" maxLength={80} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:w-[380px]">
          <div>
            <label htmlFor="my-status" className="field-label">Status</label>
            <select id="my-status" value={status} onChange={(e) => setStatus(e.target.value)} className="field-input">
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="my-category" className="field-label">Category</label>
            <select id="my-category" value={category} onChange={(e) => setCategory(e.target.value)} className="field-input">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <CardsSkeleton count={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : donations.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={hasFilters ? 'No donations match your filters' : 'No active donations'}
          description={hasFilters ? 'Try a different search, status or category, or clear the filters.' : 'Create a donation to offer surplus food to verified welfare organizations. Completed and cancelled donations are in Donation History.'}
          action={hasFilters ? <Button variant="outline" onClick={() => { setQ(''); setStatus(''); setCategory(''); }}>Clear filters</Button> : <Button href="/donor/donations/new">Add Food Donation</Button>}
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted"><span className="num font-semibold text-ink">{data.pagination.total}</span> {data.pagination.total === 1 ? 'donation' : 'donations'}</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {donations.map((donation) => (
              <div key={donation._id} className="flex flex-col">
                <DonationCard donation={donation} href={`/donor/donations/${donation._id}`} />
                {donation.pendingRequestsCount > 0 ? (
                  <p className="mt-2 rounded-xl border border-[#F6E3B4] bg-[#FDF4DF] px-3.5 py-2 text-center text-xs font-semibold text-[#8A5A00]">
                    {donation.pendingRequestsCount} pending request{donation.pendingRequestsCount === 1 ? '' : 's'} waiting for your decision
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          {data.pagination ? <Pagination className="mt-8" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} /> : null}
        </>
      )}
    </div>
  );
}
