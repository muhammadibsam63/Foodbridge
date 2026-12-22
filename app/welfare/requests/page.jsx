'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, ClipboardList, MapPin, Package, X } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { ConfirmDialog } from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
  { value: 'all', label: 'All' },
];

export default function WelfareRequestsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const { data, loading, error, reload } = useFetch(`/api/requests?limit=40${tab === 'all' ? '' : `&status=${tab}`}`);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const requests = data?.requests || [];

  async function withdrawRequest() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await apiFetch(`/api/requests/${cancelTarget._id}/cancel`, { method: 'POST' });
      toast.success('Request withdrawn', res.message);
      setCancelTarget(null);
      reload();
    } catch (err) {
      toast.error('Could not withdraw request', err.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="My requests"
        title="My requests"
        description="Track every donation your organization asked for. Pending requests can be withdrawn until the donor responds."
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-5 w-full sm:w-fit" />

      {loading ? (
        <PageLoader label="Loading requests…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === 'pending' ? 'No pending requests' : tab === 'approved' ? 'No approved requests' : 'No requests in this tab'}
          description="Browse live food donations in Karachi and send a request with your collection plan. The donor will accept or decline it."
          action={<Button href="/welfare/browse">Browse available food</Button>}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <article key={r._id} className="card p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                  <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="80px" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-[17px] font-bold text-ink">{r.donation?.title || 'Donation'}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {r.donation?.pickupArea || 'Karachi'}</span>
                        <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" aria-hidden="true" /> Listed {formatQuantity(r.donation?.quantity || 0, unitLabel(r.donation?.quantityUnit || ''))}</span>
                        <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> Pickup by {r.donation ? formatShortDateTime(r.donation.pickupWindowEnd) : '—'}</span>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={r.status} />
                      {r.donation ? <StatusBadge status={r.donation.status} /> : null}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-forest">
                      You requested {formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}
                    </span>
                    <span className="text-xs text-muted">Sent {relativeTime(r.createdAt)}</span>
                    {r.respondedAt ? <span className="text-xs text-muted">· Answered {relativeTime(r.respondedAt)}</span> : null}
                  </div>

                  {r.donorResponseNote ? (
                    <p className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-ink/80">
                      <span className="font-semibold text-ink">Donor note: </span>{r.donorResponseNote}
                    </p>
                  ) : null}

                  {r.status === 'approved' && r.donation ? (
                    <p className="mt-3 rounded-xl border border-emerald-100 bg-mint/50 px-3.5 py-2.5 text-[13px] leading-relaxed text-forest">
                      {r.donation.pickupAddress ? (
                        <>Pickup address: <strong className="font-semibold">{r.donation.pickupAddress}</strong>. </>
                      ) : null}
                      {r.donation.status === 'ready_for_pickup'
                        ? 'The donor marked it ready. Collect it during the window and verify with the pickup code.'
                        : r.donation.status === 'picked_up'
                          ? 'Pickup verified. Record the distribution to complete this donation.'
                          : r.donation.status === 'completed'
                            ? 'Completed. Thank you for closing the loop.'
                            : 'Waiting for the donor to mark it ready for pickup.'}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {r.status === 'approved' ? (
                      <>
                        <Button href="/welfare/pickups" size="sm" variant="outline">Pickup management</Button>
                        {r.donation?.status === 'ready_for_pickup' ? <Button href="/welfare/verify" size="sm">Verify pickup</Button> : null}
                        {r.donation?.status === 'picked_up' ? <Button href="/welfare/distribution" size="sm">Record distribution</Button> : null}
                      </>
                    ) : null}
                    {r.status === 'pending' ? (
                      <Button size="sm" variant="dangerSoft" onClick={() => setCancelTarget(r)}>
                        <X className="h-4 w-4" aria-hidden="true" /> Withdraw request
                      </Button>
                    ) : null}
                    {r.donation && ['available', 'requested'].includes(r.donation.status) ? (
                      <Link href={`/welfare/browse/${r.donation._id}`} className="text-[13px] font-semibold text-emerald hover:text-forest">View listing →</Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={withdrawRequest}
        title="Withdraw this request?"
        description={`Your request for "${cancelTarget?.donation?.title || 'this donation'}" will be withdrawn. You can request again only if the donation is still available (one request per donation).`}
        confirmLabel="Withdraw request"
        cancelLabel="Keep request"
        tone="danger"
        loading={cancelling}
      />
    </div>
  );
}
