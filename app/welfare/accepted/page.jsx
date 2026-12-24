'use client';

import {
  faBookOpen,
  faCalendarCheck,
  faClock,
  faHandHoldingHeart,
  faLocationDot,
  faPhone,
  faQrcode,
  faShieldHalved,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime, timeUntil } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, InfoTile, ProgressSteps } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { TableSkeleton } from '@/components/ui/Skeleton';
import AssignVolunteer from '@/components/welfare/AssignVolunteer';
import { asArray } from '@/components/volunteer/ops';

function stepsFor(d) {
  const ready = ['ready_for_pickup', 'picked_up', 'completed'].includes(d?.status);
  const pickedUp = ['picked_up', 'completed'].includes(d?.status);
  const completed = d?.status === 'completed';
  return [
    { label: 'Request accepted', state: 'done' },
    { label: 'Ready for pickup', state: ready ? 'done' : 'current' },
    { label: 'Pickup verified', state: pickedUp ? 'done' : ready ? 'current' : 'todo' },
    { label: 'Distribution recorded', state: completed ? 'done' : pickedUp ? 'current' : 'todo' },
  ];
}

export default function WelfareAcceptedPage() {
  const { data, loading, error, reload } = useFetch('/api/requests?status=approved&limit=50');
  const volunteersFetch = useFetch('/api/welfare/volunteers');
  const requests = data?.requests || [];
  const volunteers = asArray(volunteersFetch.data, ['volunteers', 'items']);

  return (
    <div>
      <PageHeader
        eyebrow="Accepted donations"
        title="Accepted donations"
        description="Donations your organization can collect. The exact pickup address and donor contact are shown here only for your organization."
      >
        <Button href="/welfare/pickups" variant="outline" className="min-h-11">
          <Icon icon={faTruckFast} className="h-4 w-4" />
          Pickup management
        </Button>
      </PageHeader>

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={faHandHoldingHeart}
          title="No accepted donations yet"
          description="When a donor accepts one of your requests, the donation appears here with the full pickup address, collection window and donor contact."
          action={
            <Button href="/welfare/browse">
              <Icon icon={faBookOpen} className="h-4 w-4" />
              Browse available food
            </Button>
          }
        />
      ) : (
        <Stagger className="space-y-5">
          {requests.map((r) => {
            const d = r.donation;
            const v = r.verification;
            const ready = d?.status === 'ready_for_pickup';
            const pickedUp = d?.status === 'picked_up';
            const completed = d?.status === 'completed';
            return (
              <article key={r._id} className="card overflow-hidden transition hover:shadow-lift">
                <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
                  <span className="relative hidden h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="96px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-[18px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          Accepted {r.respondedAt ? relativeTime(r.respondedAt) : ''} · You requested{' '}
                          {formatQuantity(r.requestedQuantity, unitLabel(d?.quantityUnit || ''))}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <StatusBadge status={d?.status} />
                        {ready && d?.pickupWindowEnd ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-softemerald">
                            <Icon icon={faClock} className="h-3 w-3" />
                            {timeUntil(d.pickupWindowEnd)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <ProgressSteps steps={stepsFor(d)} className="mt-4" />

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <InfoTile
                        icon={faLocationDot}
                        label="Pickup address"
                        value={d?.pickupAddress || `${d?.pickupArea || 'Karachi'} (address unlocked after acceptance)`}
                      />
                      <InfoTile
                        icon={faCalendarCheck}
                        label="Pickup window"
                        value={d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}
                        sub={d?.pickupWindowEnd ? timeUntil(d.pickupWindowEnd) : null}
                      />
                      <InfoTile
                        icon={faUser}
                        label="Donor"
                        value={r.donorContact?.name || d?.donorName || 'FoodBridge donor'}
                        sub={r.donorContact?.phone || 'Donor phone is not available on this profile.'}
                      />
                      <InfoTile
                        icon={faPhone}
                        label="Our pickup contact"
                        value={`${r.pickupContactName} · ${r.pickupContactPhone}`}
                        sub={r.vehicleType ? `Transport: ${r.vehicleType}` : null}
                      />
                    </div>

                    {d?.specialInstructions ? (
                      <p className="mt-4 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Donor instructions: </span>
                        {d.specialInstructions}
                      </p>
                    ) : null}
                    {r.collectionNotes ? (
                      <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Your collection plan: </span>
                        {r.collectionNotes}
                      </p>
                    ) : null}
                    {r.donorResponseNote ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Donor note: </span>
                        {r.donorResponseNote}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-soft/60 px-5 py-4 sm:px-6">
                  <div className="flex min-w-0 items-start gap-2.5 text-[13px] leading-relaxed text-muted">
                    <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                    <span>
                      {d?.status === 'accepted' && 'Waiting for the donor to mark it ready and generate the one-time pickup code.'}
                      {ready &&
                        (v && ['active', 'expired'].includes(v.status)
                          ? 'Donor marked it ready. Verify the pickup with the code or QR at handover.'
                          : 'The donation is ready for pickup.')}
                      {pickedUp && 'Pickup verified. Record how the food was distributed to complete the donation.'}
                      {completed && 'Completed. Distribution was recorded.'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button href="/welfare/pickups" variant="outline" size="sm" className="min-h-10">
                      Pickup management
                    </Button>
                    {d?.status === 'ready_for_pickup' ? (
                      <Button href="/welfare/verify" size="sm" className="min-h-10">
                        <Icon icon={faQrcode} className="h-4 w-4" />
                        Verify pickup
                      </Button>
                    ) : null}
                    {pickedUp ? (
                      <Button href="/welfare/distribution" size="sm" className="min-h-10">
                        Record distribution
                      </Button>
                    ) : null}
                  </div>
                </div>

                {!['picked_up', 'completed', 'cancelled', 'expired'].includes(d?.status) ? (
                  <AssignVolunteer
                    request={r}
                    volunteers={volunteers}
                    loading={volunteersFetch.loading}
                    error={volunteersFetch.error}
                    onReload={() => volunteersFetch.reload()}
                    onAssigned={() => reload({ silent: true })}
                  />
                ) : null}
              </article>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
