'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faBookOpen,
  faBoxOpen,
  faCalendarCheck,
  faClipboardList,
  faLocationDot,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, ProgressSteps } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { ConfirmDialog } from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
  { value: 'all', label: 'All' },
];

function stepsFor(r) {
  const donationStatus = r.donation?.status;
  const accepted = ['approved', 'completed'].includes(r.status);
  const pickedUp = ['picked_up', 'completed'].includes(donationStatus) || r.status === 'completed';
  const completed = donationStatus === 'completed' || r.status === 'completed';
  const bad = ['rejected', 'cancelled', 'expired'].includes(r.status);
  return [
    { label: 'Request sent', state: 'done', at: formatShortDateTime(r.createdAt) },
    {
      label: bad ? `Donor ${r.status}` : 'Donor decision',
      state: accepted ? 'done' : bad ? 'bad' : 'current',
      at: r.respondedAt ? formatShortDateTime(r.respondedAt) : null,
    },
    {
      label: donationStatus === 'ready_for_pickup' ? 'Ready for pickup' : 'Pickup verified',
      state: pickedUp ? 'done' : accepted ? 'current' : 'todo',
    },
    { label: 'Distribution recorded', state: completed ? 'done' : pickedUp ? 'current' : 'todo' },
  ];
}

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
      >
        <Button href="/welfare/browse" variant="outline" className="min-h-11">
          <Icon icon={faBookOpen} className="h-4 w-4" />
          Browse food
        </Button>
      </PageHeader>

      <Tabs
        tabs={TABS.map((t) => (t.value === tab && requests.length ? { ...t, count: requests.length } : t))}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={faClipboardList}
          title={tab === 'pending' ? 'No pending requests' : tab === 'approved' ? 'No approved requests' : 'No requests in this tab'}
          description="Browse live food donations in Karachi and send a request with your collection plan. The donor will accept or decline it."
          action={
            <Button href="/welfare/browse">
              <Icon icon={faBookOpen} className="h-4 w-4" />
              Browse available food
            </Button>
          }
        />
      ) : (
        <Stagger depKey={tab} className="space-y-4">
          {requests.map((r) => (
            <article key={r._id} className="card p-5 transition hover:shadow-lift sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                  <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="80px" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-[17px] font-bold text-ink">{r.donation?.title || 'Donation'}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald" /> {r.donation?.pickupArea || 'Karachi'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon icon={faBoxOpen} className="h-3.5 w-3.5 text-emerald" /> Listed{' '}
                          {formatQuantity(r.donation?.quantity || 0, unitLabel(r.donation?.quantityUnit || ''))}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon icon={faCalendarCheck} className="h-3.5 w-3.5 text-emerald" /> Pickup by{' '}
                          {r.donation ? formatShortDateTime(r.donation.pickupWindowEnd) : '—'}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge status={r.status} />
                      {r.donation ? <StatusBadge status={r.donation.status} /> : null}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-mint px-3 py-1.5 font-semibold text-softemerald">
                      <Icon icon={faBoxOpen} className="h-3.5 w-3.5" />
                      You requested {formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}
                    </span>
                    <span className="text-xs text-muted">Sent {relativeTime(r.createdAt)}</span>
                    {r.respondedAt ? <span className="text-xs text-muted">· Answered {relativeTime(r.respondedAt)}</span> : null}
                  </div>

                  <ProgressSteps steps={stepsFor(r)} className="mt-4" />

                  {r.donorResponseNote ? (
                    <p className="mt-4 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-ink/80">
                      <span className="font-semibold text-ink">Donor note: </span>
                      {r.donorResponseNote}
                    </p>
                  ) : null}

                  {r.status === 'approved' && r.donation ? (
                    <p className="mt-4 rounded-2xl border border-emerald-100 bg-mint/50 px-4 py-3 text-[13px] leading-relaxed text-softemerald">
                      {r.donation.pickupAddress ? (
                        <>
                          Pickup address: <strong className="font-semibold">{r.donation.pickupAddress}</strong>.{' '}
                        </>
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
                        <Button href="/welfare/pickups" size="sm" variant="outline" className="min-h-10">
                          Pickup management
                        </Button>
                        {r.donation?.status === 'ready_for_pickup' ? (
                          <Button href="/welfare/verify" size="sm" className="min-h-10">
                            Verify pickup
                          </Button>
                        ) : null}
                        {r.donation?.status === 'picked_up' ? (
                          <Button href="/welfare/distribution" size="sm" className="min-h-10">
                            Record distribution
                          </Button>
                        ) : null}
                      </>
                    ) : null}
                    {r.status === 'pending' ? (
                      <Button size="sm" variant="dangerSoft" className="min-h-10" onClick={() => setCancelTarget(r)}>
                        <Icon icon={faXmark} className="h-4 w-4" /> Withdraw request
                      </Button>
                    ) : null}
                    {r.donation && ['available', 'requested'].includes(r.donation.status) ? (
                      <Link
                        href={`/welfare/browse/${r.donation._id}`}
                        className="group inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-[13px] font-semibold text-emerald transition hover:text-softemerald"
                      >
                        View listing
                        <Icon icon={faArrowRight} className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </Stagger>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={withdrawRequest}
        title="Withdraw this request?"
        description={`Your request for "${cancelTarget?.donation?.title || 'this donation'}" will be withdrawn. You can request again only if the donation is still available (one request per donation).`}
        confirmLabel={cancelling ? 'Withdrawing…' : 'Withdraw request'}
        cancelLabel="Keep request"
        tone="danger"
        loading={cancelling}
      />
    </div>
  );
}
