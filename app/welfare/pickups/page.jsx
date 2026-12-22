'use client';

import Link from 'next/link';
import { CalendarClock, CheckCircle2, Clock, MapPin, Phone, QrCode, ScanLine, Truck, User } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime, timeUntil } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Tabs from '@/components/ui/Tabs';
import { PageLoader } from '@/components/ui/Skeleton';
import { useState } from 'react';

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
        <Button href="/welfare/verify">
          <ScanLine className="h-4 w-4" aria-hidden="true" />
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
        <PageLoader label="Loading pickups…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={tab === 'active' ? 'No pickups in progress' : 'No completed pickups yet'}
          description={
            tab === 'active'
              ? 'Accepted donations appear here. When the donor marks one ready, you get a notification and can verify the pickup with the code.'
              : 'Verified pickups are listed here with their timestamps.'
          }
          action={<Button href="/welfare/accepted" variant="outline">View accepted donations</Button>}
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const d = item.donation;
            const org = item.organization;
            const live = item.status === 'active' && item.expiresAt && new Date(item.expiresAt).getTime() > Date.now();
            const expired = item.status === 'expired' || (item.status === 'active' && !live);
            const steps = [
              { label: 'Request accepted', done: true, at: null },
              { label: 'Ready for pickup', done: ['active', 'expired', 'used', 'revoked'].includes(item.status), at: item.issuedAt },
              { label: 'Pickup verified', done: item.status === 'used', at: item.usedAt },
              { label: 'Distribution recorded', done: d?.status === 'completed', at: d?.status === 'completed' ? d.pickupWindowEnd : null },
            ];
            return (
              <article key={`${item.kind}-${item._id || item.requestId}`} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                  <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="80px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}, Karachi` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {expired && item.status !== 'expired' ? <Badge tone="amber">Code expired</Badge> : null}
                        <StatusBadge status={item.status} />
                        {item.status === 'used' ? <StatusBadge status={d?.status} /> : null}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2.5 text-[13px] text-ink/85 sm:grid-cols-2">
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                        <span>{d?.pickupAddress || d?.pickupArea || 'Pickup address appears after acceptance'}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                        <span>Window: {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <User className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                        <span>Donor: {d?.donorName || 'FoodBridge donor'}{item.request?.pickupContactPhone ? '' : ''}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                        <span>Our contact: {item.request?.pickupContactName || org?.contactPerson || '—'}{item.request?.vehicleType ? ` · ${item.request.vehicleType}` : ''}</span>
                      </p>
                    </div>

                    {/* Timeline */}
                    <ol className="mt-5 grid gap-3 sm:grid-cols-4">
                      {steps.map((step) => (
                        <li key={step.label} className={`rounded-xl border px-3 py-2.5 ${step.done ? 'border-emerald-100 bg-mint/50' : 'border-line bg-canvas'}`}>
                          <p className={`flex items-center gap-1.5 text-xs font-semibold ${step.done ? 'text-forest' : 'text-muted'}`}>
                            {step.done ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                            {step.label}
                          </p>
                          {step.at ? <p className="mt-1 text-[11px] text-muted">{formatDateTime(step.at)}</p> : null}
                        </li>
                      ))}
                    </ol>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      {item.status === 'awaiting_ready' ? (
                        <p className="rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#7a5200]">
                          Waiting for the donor to mark the donation ready. The pickup code appears here when they do.
                        </p>
                      ) : null}
                      {live ? (
                        <>
                          <Button href={`/welfare/verify?requestId=${item.requestId}`} size="sm">
                            <QrCode className="h-4 w-4" aria-hidden="true" />
                            Verify pickup with code
                          </Button>
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.expiresAt ? `Code valid until ${formatShortDateTime(item.expiresAt)} (${timeUntil(item.expiresAt)})` : ''}
                          </span>
                        </>
                      ) : null}
                      {expired && item.status !== 'used' ? (
                        <p className="rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#7a5200]">
                          The pickup code expired. Ask the donor to open Pickup Status and generate a new code.
                        </p>
                      ) : null}
                      {item.status === 'used' && d?.status === 'picked_up' ? (
                        <Button href="/welfare/distribution" size="sm">Record distribution</Button>
                      ) : null}
                      {item.status === 'revoked' ? (
                        <p className="rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-2.5 text-[13px] text-[#8F2626]">
                          This pickup was cancelled by the donor or an admin. The code no longer works.
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-center text-[13px] text-muted">
        Have a code from the donor?{' '}
        <Link href="/welfare/verify" className="link">Go to Pickup Verification</Link>
      </p>
    </div>
  );
}
