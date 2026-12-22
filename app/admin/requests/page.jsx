'use client';

import { useEffect, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

export default function AdminRequestsPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    `/api/requests?limit=15&page=${page}${status ? `&status=${status}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`
  );

  useEffect(() => {
    setPage(1);
  }, [q, status]);

  const requests = data?.requests || [];
  const pagination = data?.pagination;

  return (
    <div>
      <PageHeader
        eyebrow="Request management"
        title="Request management"
        description="Monitor every donation request between welfare organizations and donors. Requests are read-only for admins; use Donation Management to stop a problematic listing."
      />

      <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} className="mb-4 w-full sm:w-fit" />

      <div className="mb-5 relative sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search organization or pickup contact…" className="field-input pl-9" aria-label="Search requests" />
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={status || q ? 'No requests match your filters' : 'No donation requests yet'}
          description={status || q ? 'Try another status or search term.' : 'When a welfare organization requests a donation, it appears here with its full history.'}
          action={status || q ? <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Donation</th>
                    <th className="px-4 py-3 font-semibold">Organization</th>
                    <th className="px-4 py-3 font-semibold">Requested</th>
                    <th className="px-4 py-3 font-semibold">Pickup contact</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Timeline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {requests.map((r) => (
                    <tr key={r._id} className="align-top transition hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-3">
                          <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-emerald-50 sm:block">
                            <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="44px" />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-ink">{r.donation?.title || 'Donation'}</span>
                            <span className="mt-0.5 block text-xs text-muted">{r.donation?.pickupArea || 'Karachi'} · listed {formatQuantity(r.donation?.quantity || 0, unitLabel(r.donation?.quantityUnit || ''))}</span>
                            {r.donation?.pickupAddress ? <span className="mt-1 block max-w-[240px] text-[11px] leading-relaxed text-muted">{r.donation.pickupAddress}</span> : null}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px]">
                        <p className="font-medium text-ink">{r.organization?.orgName || 'Unknown organization'}</p>
                        <p className="mt-0.5 text-xs text-muted">{r.organization?.area || 'Karachi'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] font-medium text-ink">{formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}</td>
                      <td className="px-4 py-3.5 text-[13px]">
                        <p className="font-medium text-ink">{r.pickupContactName}</p>
                        <p className="mt-0.5 text-xs text-muted">{r.pickupContactPhone}{r.vehicleType ? ` · ${r.vehicleType}` : ''}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge status={r.status} />
                          {r.donation?.status ? <StatusBadge status={r.donation.status} /> : null}
                        </div>
                        {r.donorResponseNote ? <p className="mt-1.5 max-w-[200px] rounded-md bg-canvas px-2 py-1 text-[11px] leading-relaxed text-muted">{r.donorResponseNote}</p> : null}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        <p>Sent {relativeTime(r.createdAt)}</p>
                        {r.respondedAt ? <p className="mt-0.5">Answered {formatShortDateTime(r.respondedAt)}</p> : null}
                        {r.pickedUpAt ? <p className="mt-0.5">Picked up {formatShortDateTime(r.pickedUpAt)}</p> : null}
                        {r.completedAt ? <p className="mt-0.5 font-medium text-forest">Completed {formatShortDateTime(r.completedAt)}</p> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} request{pagination.total === 1 ? '' : 's'} match</p> : null}
          </div>
        </>
      )}
    </div>
  );
}
