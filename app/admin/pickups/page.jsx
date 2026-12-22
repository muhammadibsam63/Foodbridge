'use client';

import { useState } from 'react';
import { Truck } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'awaiting_ready', label: 'Awaiting ready' },
  { value: 'active', label: 'Active codes' },
  { value: 'used', label: 'Verified' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

export default function AdminPickupsPage() {
  const { data, loading, error, reload } = useFetch('/api/pickups');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const all = data?.pickups || [];
  const counts = all.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const filtered = filter === 'all' ? all : all.filter((item) => item.status === filter);
  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const items = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div>
      <PageHeader
        eyebrow="Pickup management"
        title="Pickup management"
        description="Monitor pickup verification across the platform: donations waiting to be marked ready, active one-time codes, verified handovers and codes that expired or were revoked. Codes are never shown to admins."
      />

      <Tabs
        tabs={FILTERS.map((f) => ({ ...f, count: f.value === 'all' ? all.length : counts[f.value] || 0 }))}
        value={filter}
        onChange={(value) => { setFilter(value); setPage(1); }}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={filter === 'all' ? 'No pickups yet' : `No pickups with status "${filter.replaceAll('_', ' ')}"`}
          description="Pickups appear when a donor accepts a request. The one-time code is created when the donor marks the donation ready for pickup."
          action={filter !== 'all' ? <Button variant="outline" onClick={() => setFilter('all')}>Show all pickups</Button> : null}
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
                    <th className="px-4 py-3 font-semibold">Pickup contact</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Code issued</th>
                    <th className="px-4 py-3 font-semibold">Expires</th>
                    <th className="px-4 py-3 font-semibold">Verified</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((item) => (
                    <tr key={`${item.kind}-${item.requestId}`} className="align-top transition hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{item.donation?.title || 'Donation'}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {item.donation ? `${formatQuantity(item.donation.quantity, unitLabel(item.donation.quantityUnit))} · ${item.donation.pickupArea}` : ''}
                        </p>
                        {item.donation?.status ? <div className="mt-1.5"><StatusBadge status={item.donation.status} /></div> : null}
                      </td>
                      <td className="px-4 py-3.5 text-[13px]">
                        <p className="font-medium text-ink">{item.organization?.orgName || '—'}</p>
                        <p className="mt-0.5 text-xs text-muted">{item.organization?.area || 'Karachi'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px]">
                        <p className="font-medium text-ink">{item.request?.pickupContactName || '—'}</p>
                        <p className="mt-0.5 text-xs text-muted">{item.request?.pickupContactPhone || '—'}{item.request?.vehicleType ? ` · ${item.request.vehicleType}` : ''}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={item.status} />
                        {item.method ? <p className="mt-1 text-[11px] text-muted">via {item.method === 'qr' ? 'QR token' : '6-digit code'}</p> : null}
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">{item.issuedAt ? formatShortDateTime(item.issuedAt) : <span className="text-xs text-muted">Not generated yet</span>}</td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">{item.expiresAt ? formatShortDateTime(item.expiresAt) : <span className="text-xs text-muted">—</span>}</td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">{item.usedAt ? formatDateTime(item.usedAt) : <span className="text-xs text-muted">Not yet</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
            <p className="text-xs text-muted">{filtered.length} pickup{filtered.length === 1 ? '' : 's'} {filter === 'all' ? '' : `with status "${filter.replaceAll('_', ' ')}"`}</p>
          </div>
        </>
      )}
    </div>
  );
}
