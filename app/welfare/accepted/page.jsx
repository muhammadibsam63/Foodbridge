'use client';

import { CalendarClock, HandHeart, MapPin, Phone, ShieldCheck, User } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime, timeUntil } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { PageLoader } from '@/components/ui/Skeleton';

export default function WelfareAcceptedPage() {
  const { data, loading, error, reload } = useFetch('/api/requests?status=approved&limit=50');
  const requests = data?.requests || [];

  return (
    <div>
      <PageHeader
        eyebrow="Accepted donations"
        title="Accepted donations"
        description="Donations your organization can collect. The exact pickup address and donor contact are shown here only for your organization."
      />

      {loading ? (
        <PageLoader label="Loading accepted donations…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={HandHeart}
          title="No accepted donations yet"
          description="When a donor accepts one of your requests, the donation appears here with the full pickup address, collection window and donor contact."
          action={<Button href="/welfare/browse">Browse available food</Button>}
        />
      ) : (
        <div className="space-y-5">
          {requests.map((r) => {
            const d = r.donation;
            const v = r.verification;
            const ready = d?.status === 'ready_for_pickup';
            const pickedUp = d?.status === 'picked_up';
            const completed = d?.status === 'completed';
            return (
              <article key={r._id} className="card overflow-hidden">
                <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
                  <span className="relative hidden h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="96px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-[18px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          Accepted {r.respondedAt ? relativeTime(r.respondedAt) : ''} · You requested {formatQuantity(r.requestedQuantity, unitLabel(d?.quantityUnit || ''))}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <StatusBadge status={d?.status} />
                        {d?.status === 'ready_for_pickup' && d?.pickupWindowEnd ? (
                          <span className="text-[11px] font-semibold text-forest">{timeUntil(d.pickupWindowEnd)}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
                      <div className="rounded-xl border border-line bg-canvas p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Pickup address
                        </p>
                        <p className="mt-1.5 font-medium leading-relaxed text-ink">{d?.pickupAddress || `${d?.pickupArea || 'Karachi'} (address unlocked after acceptance)`}</p>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> Pickup window
                        </p>
                        <p className="mt-1.5 font-medium leading-relaxed text-ink">
                          {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                          <User className="h-3.5 w-3.5" aria-hidden="true" /> Donor
                        </p>
                        <p className="mt-1.5 font-medium leading-relaxed text-ink">
                          {r.donorContact?.name || d?.donorName || 'FoodBridge donor'}
                          {r.donorContact?.phone ? (
                            <span className="mt-0.5 flex items-center gap-1.5 text-muted"><Phone className="h-3.5 w-3.5" aria-hidden="true" /> {r.donorContact.phone}</span>
                          ) : (
                            <span className="mt-0.5 block text-xs font-normal text-muted">Donor phone is not available on this profile.</span>
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" /> Our pickup contact
                        </p>
                        <p className="mt-1.5 font-medium leading-relaxed text-ink">
                          {r.pickupContactName} · {r.pickupContactPhone}
                          {r.vehicleType ? <span className="mt-0.5 block text-xs font-normal text-muted">Transport: {r.vehicleType}</span> : null}
                        </p>
                      </div>
                    </div>

                    {d?.specialInstructions ? (
                      <p className="mt-4 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Donor instructions: </span>{d.specialInstructions}
                      </p>
                    ) : null}

                    {r.collectionNotes ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Your collection plan: </span>{r.collectionNotes}
                      </p>
                    ) : null}

                    {r.donorResponseNote ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Donor note: </span>{r.donorResponseNote}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/60 px-5 py-4 sm:px-6">
                  <div className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                    <span>
                      {d?.status === 'accepted' && 'Waiting for the donor to mark it ready and generate the one-time pickup code.'}
                      {ready && (v && ['active', 'expired'].includes(v.status) ? 'Donor marked it ready. Verify the pickup with the code or QR at handover.' : 'The donation is ready for pickup.')}
                      {pickedUp && 'Pickup verified. Record how the food was distributed to complete the donation.'}
                      {completed && 'Completed. Distribution was recorded.'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button href="/welfare/pickups" variant="outline" size="sm">Pickup management</Button>
                    {ready || d?.status === 'accepted' ? <Button href="/welfare/verify" size="sm">Verify pickup</Button> : null}
                    {pickedUp ? <Button href="/welfare/distribution" size="sm">Record distribution</Button> : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
