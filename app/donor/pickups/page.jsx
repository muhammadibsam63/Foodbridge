'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime, timeUntil } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Tabs from '@/components/ui/Tabs';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const TABS = [
  { value: 'active', label: 'In progress' },
  { value: 'used', label: 'Verified pickups' },
  { value: 'closed', label: 'Closed codes' },
];

function PickupCard({ item, onReady, busy }) {
  const [qr, setQr] = useState('');
  const expired = item.status === 'active' && item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now();
  const live = item.status === 'active' && !expired;

  useEffect(() => {
    let cancelled = false;
    if (live && item.qrPayload) {
      import('qrcode')
        .then((mod) => mod.toDataURL(item.qrPayload, { width: 220, margin: 1, color: { dark: '#075B39', light: '#ffffff' } }))
        .then((url) => {
          if (!cancelled) setQr(url);
        })
        .catch(() => setQr(''));
    } else {
      setQr('');
    }
    return () => {
      cancelled = true;
    };
  }, [live, item.qrPayload]);

  const d = item.donation;
  const org = item.organization;
  const request = item.request;

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
            <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="80px" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
              {expired ? <Badge tone="amber">Code expired</Badge> : <StatusBadge status={item.status} />}
            </div>
            <p className="mt-1 text-xs text-muted">
              {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}, Karachi` : ''}
            </p>

            <div className="mt-3 grid gap-2 text-[13px] text-ink/85 sm:grid-cols-2">
              <p className="flex items-start gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                <span>
                  <span className="font-semibold">{org?.orgName || 'Organization'}</span>
                  {org?.area ? <span className="text-muted"> · {org.area}</span> : null}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                <span>Pickup window: {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                <span>{d?.pickupAddress || d?.pickupArea}</span>
              </p>
              <p className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                <span>
                  {request?.pickupContactName || org?.contactPerson || 'Contact'}
                  {request?.pickupContactPhone ? ` · ${request.pickupContactPhone}` : ''}
                </span>
              </p>
            </div>

            {d?.specialInstructions ? (
              <p className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Your instructions: </span>
                {d.specialInstructions}
              </p>
            ) : null}

            {item.kind === 'awaiting_ready' ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button size="sm" onClick={() => onReady(item.requestId)} loading={busy}>
                  {!busy ? <QrCode className="h-4 w-4" aria-hidden="true" /> : null}
                  Mark ready for pickup
                </Button>
                <p className="text-xs leading-relaxed text-muted">
                  This creates a one-time pickup code and notifies the organization that the food is ready.
                </p>
              </div>
            ) : null}

            {expired ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline" onClick={() => onReady(item.requestId)} loading={busy}>
                  {!busy ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
                  Generate a new code
                </Button>
                <p className="text-xs leading-relaxed text-muted">The old code no longer works. A new code keeps the same expiry rule.</p>
              </div>
            ) : null}

            {item.status === 'used' ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-100 bg-mint/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-forest">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Pickup verified {item.usedAt ? `on ${formatDateTime(item.usedAt)}` : ''} via {item.method === 'qr' ? 'QR code' : '6-digit code'}.
                  {d?.status === 'picked_up' ? ' Waiting for the organization to record the distribution.' : d?.status === 'completed' ? ' Distribution was recorded. This donation is complete.' : ''}
                </span>
              </p>
            ) : null}

            {item.status === 'revoked' ? (
              <p className="mt-4 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-2.5 text-[13px] text-[#8F2626]">
                This pickup code was revoked because the donation was cancelled.
              </p>
            ) : null}

            <div className="mt-4">
              <Link href={`/donor/donations/${d?._id}`} className="text-[13px] font-semibold text-emerald hover:text-forest">
                View donation details →
              </Link>
            </div>
          </div>
        </div>

        {live ? (
          <div className="w-full shrink-0 rounded-2xl border border-emerald-100 bg-mint/40 p-4 sm:p-5 lg:w-[240px]">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-forest">One-time pickup code</p>
            <p className="num mt-2 text-center font-display text-[34px] font-extrabold tracking-[0.22em] text-forest">{item.code}</p>
            {qr ? (
              <div className="mx-auto mt-3 w-fit rounded-xl border border-line bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="Pickup QR code" width={144} height={144} className="h-36 w-36" />
              </div>
            ) : (
              <div className="mx-auto mt-3 flex h-36 w-36 items-center justify-center rounded-xl border border-line bg-white text-muted">
                <QrCode className="h-8 w-8" aria-hidden="true" />
              </div>
            )}
            <p className="mt-3 text-center text-[12px] leading-relaxed text-forest">
              {item.expiresAt ? `Valid until ${formatShortDateTime(item.expiresAt)} (${timeUntil(item.expiresAt)})` : ''}
            </p>
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/70 px-2.5 py-2 text-[11px] leading-relaxed text-ink/70">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Show this code or QR at handover. The organization enters it in Pickup Verification. It works only once.
            </p>
          </div>
        ) : null}

        {item.kind === 'awaiting_ready' ? (
          <div className="flex w-full shrink-0 items-center justify-center rounded-2xl border border-dashed border-line bg-canvas p-5 text-center lg:w-[200px]">
            <div>
              <QrCode className="mx-auto h-7 w-7 text-muted" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-ink">No code yet</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">Mark ready to generate the one-time pickup code.</p>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function DonorPickupsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/pickups');
  const [tab, setTab] = useState('active');
  const [busyId, setBusyId] = useState('');

  const all = data?.pickups || [];
  const filtered = all.filter((item) => {
    const expired = item.status === 'active' && item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now();
    if (tab === 'active') return ['awaiting_ready', 'active'].includes(item.status);
    if (tab === 'used') return item.status === 'used';
    return ['revoked', 'expired'].includes(item.status);
  });

  const counts = {
    active: all.filter((i) => ['awaiting_ready', 'active'].includes(i.status)).length,
    used: all.filter((i) => i.status === 'used').length,
  };

  async function markReady(requestId) {
    setBusyId(requestId);
    try {
      const res = await apiFetch(`/api/requests/${requestId}/ready`, { method: 'POST' });
      toast.success('Pickup code ready', res.message);
      reload();
    } catch (err) {
      toast.error('Could not generate pickup code', err.message);
      reload();
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Pickup status"
        title="Pickup status"
        description="Mark accepted donations ready, then show the one-time code or QR to the organization at handover. Each code works once and expires automatically."
      />

      <Tabs
        tabs={[
          { value: 'active', label: 'In progress', count: counts.active },
          { value: 'used', label: 'Verified pickups', count: counts.used },
          { value: 'closed', label: 'Closed codes' },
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
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={tab === 'active' ? 'No pickups in progress' : tab === 'used' ? 'No verified pickups yet' : 'No closed pickup codes'}
          description={
            tab === 'active'
              ? 'When you accept a request from a welfare organization, the pickup appears here. Mark it ready to generate the one-time code.'
              : 'Verified and closed pickups are kept here for your records.'
          }
          action={<Button href="/donor/requests" variant="outline">View incoming requests</Button>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <PickupCard key={`${item.kind}-${item._id || item.requestId}`} item={item} onReady={markReady} busy={busyId === item.requestId} />
          ))}
        </div>
      )}
    </div>
  );
}
