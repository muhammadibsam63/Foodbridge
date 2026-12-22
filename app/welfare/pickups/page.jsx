'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faCalendarCheck,
  faClock,
  faHandHoldingHeart,
  faLocationDot,
  faPhone,
  faQrcode,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime, timeUntil } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { AlertBanner, ErrorCard, ProgressSteps } from '@/components/dashboard/blocks';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';

export default function WelfarePickupsPage() {
  const [tab, setTab] = useState('active');
  const { data, loading, error, reload } = useFetch('/api/pickups');
  const all = data?.pickups || [];

  const activeItems = all.filter((i) => ['awaiting_ready', 'active', 'expired'].includes(i.status));
  const usedItems = all.filter((i) => ['used', 'revoked'].includes(i.status));
  const items = tab === 'active' ? activeItems : usedItems;

  return (
    <div>
      <PageHeader
        eyebrow="Pickup management"
        title="Pickup management"
        description="Follow each accepted donation from donor approval to verified pickup. Verification uses the donor's one-time code or QR."
      >
        <Button href="/welfare/verify" size="lg" className="min-h-12">
          <Icon icon={faQrcode} className="h-4 w-4" />
          Verify a pickup
        </Button>
      </PageHeader>

      <Tabs
        tabs={[
          { value: 'active', label: 'Pickups in progress', count: activeItems.length },
          { value: 'used', label: 'Completed pickups', count: usedItems.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={faTruckFast}
          title={tab === 'active' ? 'No pickups in progress' : 'No completed pickups yet'}
          description={
            tab === 'active'
              ? 'Only donations accepted for your organization appear here. If a donor accepted another organization, that pickup stays in their portal. When a donor marks your donation ready, you get a notification and can verify the pickup with the code.'
              : 'Verified pickups are listed here with their timestamps.'
          }
          action={
            <Button href="/welfare/accepted" variant="outline">
              <Icon icon={faHandHoldingHeart} className="h-4 w-4" />
              View accepted donations
            </Button>
          }
        />
      ) : (
        <Stagger depKey={tab} className="space-y-4">
          {items.map((item) => {
            const d = item.donation;
            const org = item.organization;
            const live = item.status === 'active' && item.expiresAt && new Date(item.expiresAt).getTime() > Date.now();
            const expired = item.status === 'expired' || (item.status === 'active' && !live);
            const steps = [
              { label: 'Request accepted', state: 'done' },
              {
                label: 'Ready for pickup',
                state: ['active', 'expired', 'used', 'revoked'].includes(item.status) ? 'done' : 'current',
                at: item.issuedAt ? formatDateTime(item.issuedAt) : null,
              },
              {
                label: 'Pickup verified',
                state: item.status === 'used' ? 'done' : item.status === 'revoked' ? 'bad' : live || expired ? 'current' : 'todo',
                at: item.usedAt ? formatDateTime(item.usedAt) : null,
              },
              {
                label: 'Distribution recorded',
                state: d?.status === 'completed' ? 'done' : item.status === 'used' ? 'current' : 'todo',
              },
            ];
            return (
              <article key={`${item.kind}-${item._id || item.requestId}`} className="card p-5 transition hover:shadow-lift sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                  <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="80px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {d ? `You collect ${formatQuantity(item.request?.requestedQuantity ?? d.quantity, unitLabel(d.quantityUnit))} of ${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} listed · ${d.pickupArea}, Karachi` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {expired && item.status !== 'expired' ? <Badge tone="amber">Code expired</Badge> : null}
                        <StatusBadge status={item.status} />
                        {item.status === 'used' ? <StatusBadge status={d?.status} /> : null}
                      </div>
                    </div>

                    <ProgressSteps steps={steps} className="mt-4" />

                    <div className="mt-4 grid gap-2.5 text-[13px] text-ink/85 sm:grid-cols-2">
                      <p className="flex items-start gap-2">
                        <Icon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                        <span>{d?.pickupAddress || d?.pickupArea || 'Pickup address appears after acceptance'}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Icon icon={faCalendarCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                        <span>Window: {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Icon icon={faUser} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                        <span>Donor: {d?.donorName || 'FoodBridge donor'}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Icon icon={faPhone} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                        <span>
                          Our contact: {item.request?.pickupContactName || org?.contactPerson || '—'}
                          {item.request?.vehicleType ? ` · ${item.request.vehicleType}` : ''}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4">
                      {item.status === 'awaiting_ready' ? (
                        <AlertBanner tone="amber" icon={faClock} title="Waiting for the donor">
                          The donor has not marked this ready yet. The pickup code appears here when they do, and you
                          will get a notification.
                        </AlertBanner>
                      ) : null}
                      {live ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <Button href={`/welfare/verify?requestId=${item.requestId}`} className="min-h-11">
                            <Icon icon={faQrcode} className="h-4 w-4" />
                            Verify pickup with code
                          </Button>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                            <Icon icon={faClock} className="h-3.5 w-3.5 text-emerald" />
                            {item.expiresAt ? `Code valid until ${formatShortDateTime(item.expiresAt)} (${timeUntil(item.expiresAt)})` : ''}
                          </span>
                        </div>
                      ) : null}
                      {expired && item.status !== 'used' ? (
                        <AlertBanner tone="amber" icon={faClock} title="The pickup code expired">
                          Ask the donor to open Pickup Status and generate a new code, then verify again.
                        </AlertBanner>
                      ) : null}
                      {item.status === 'used' && d?.status === 'picked_up' ? (
                        <Button href="/welfare/distribution" className="min-h-11">
                          Record distribution
                          <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                      {item.status === 'revoked' ? (
                        <AlertBanner tone="red" title="Pickup cancelled">
                          This pickup was cancelled by the donor or an admin. The code no longer works.
                        </AlertBanner>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </Stagger>
      )}

      <p className="mt-6 text-center text-[13px] text-muted">
        Have a code from the donor?{' '}
        <Link href="/welfare/verify" className="link">
          Go to Pickup Verification
        </Link>
      </p>
    </div>
  );
}
