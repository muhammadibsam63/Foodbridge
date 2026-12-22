'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Inbox,
  Loader2,
  MapPin,
  Package,
  Refrigerator,
  Sparkles,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, categoryLabel, SAFETY_DISCLAIMER, STORAGE_MAP, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, relativeTime, timeUntil } from '@/utils/format';
import { cn } from '@/utils/cn';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FoodImage from '@/components/ui/FoodImage';
import { ConfirmDialog } from '@/components/ui/Modal';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const CANCELLABLE = ['draft', 'available', 'requested', 'accepted', 'ready_for_pickup'];
const EDITABLE = ['draft', 'available'];

const TIMELINE = [
  { key: 'createdAt', label: 'Listed' },
  { key: 'acceptedAt', label: 'Request accepted' },
  { key: 'readyAt', label: 'Ready for pickup' },
  { key: 'pickedUpAt', label: 'Pickup verified' },
  { key: 'completedAt', label: 'Distribution recorded' },
];

export default function DonorDonationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/api/donations/${id}`);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [matches, setMatches] = useState(null);
  const [matchesBusy, setMatchesBusy] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [explainBusy, setExplainBusy] = useState(false);
  const [matchesError, setMatchesError] = useState('');

  const loadMatches = useCallback(async () => {
    setMatchesBusy(true);
    setMatchesError('');
    try {
      const res = await apiFetch(`/api/donations/${id}/matches`);
      setMatches(res.matches || []);
    } catch (err) {
      setMatchesError(err.message);
    } finally {
      setMatchesBusy(false);
    }
  }, [id]);

  useEffect(() => {
    setMatches(null);
    setExplanation('');
  }, [id]);

  async function explainWithAi() {
    setExplainBusy(true);
    setMatchesError('');
    try {
      const res = await apiFetch(`/api/donations/${id}/matches?explain=1`);
      setMatches(res.matches || []);
      setExplanation(res.explanation || '');
      if (res.aiError) setMatchesError(res.aiError);
    } catch (err) {
      setMatchesError(err.message);
    } finally {
      setExplainBusy(false);
    }
  }

  async function cancelDonation() {
    setCancelling(true);
    try {
      const res = await apiFetch(`/api/donations/${id}/cancel`, { method: 'POST' });
      toast.success('Donation cancelled', res.message);
      setCancelOpen(false);
      reload();
    } catch (err) {
      toast.error('Could not cancel donation', err.message);
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <PageLoader label="Loading donation…" />;
  if (error || !data?.donation) {
    return (
      <div className="card p-10 text-center">
        <p className="text-sm text-danger">{error || 'Donation not found.'}</p>
        <Button href="/donor/donations" variant="outline" className="mt-4">Back to my donations</Button>
      </div>
    );
  }

  const d = data.donation;
  const timeline = TIMELINE.filter((step) => d[step.key]);
  const isLive = Date.now() < new Date(d.pickupWindowEnd).getTime();

  return (
    <div>
      <Link href="/donor/donations" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:text-forest">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to my donations
      </Link>

      <PageHeader eyebrow="Donation details" title={d.title}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={d.status} />
          {d.status === 'draft' || d.status === 'available' ? (
            <Button href={`/donor/donations/${d._id}/edit`} variant="outline" size="sm">
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              Edit
            </Button>
          ) : null}
          {CANCELLABLE.includes(d.status) ? (
            <Button variant="dangerSoft" size="sm" onClick={() => setCancelOpen(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Cancel donation
            </Button>
          ) : null}
          <Button href="/donor/requests" size="sm">
            <Inbox className="h-4 w-4" aria-hidden="true" />
            Incoming requests{d.requestsCount ? ` (${d.requestsCount})` : ''}
          </Button>
        </div>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative aspect-[16/8] bg-emerald-50">
              <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="(max-width: 1280px) 100vw, 720px" priority />
              <div className="absolute left-4 top-4 flex gap-2">
                <Badge tone="dark" className="bg-forest/90 backdrop-blur">{categoryLabel(d.category)}</Badge>
                {isLive && ['available', 'requested'].includes(d.status) ? <Badge tone="mint">{timeUntil(d.pickupWindowEnd)}</Badge> : null}
              </div>
            </div>
            <div className="p-6">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{d.description}</p>
              {d.descriptionAiGenerated ? (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs text-muted">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" /> AI draft reviewed by you
                </p>
              ) : null}

              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Package className="h-3.5 w-3.5" aria-hidden="true" /> Quantity</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-ink">{formatQuantity(d.quantity, unitLabel(d.quantityUnit))}</dd>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Refrigerator className="h-3.5 w-3.5" aria-hidden="true" /> Storage</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-ink">{STORAGE_MAP[d.storageConditions]}</dd>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> Prepared</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-ink">{formatDateTime(d.preparationAt)}</dd>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> Pickup window</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-ink">{formatDateTime(d.pickupWindowStart)} → {formatDateTime(d.pickupWindowEnd)}</dd>
                </div>
              </dl>

              <div className="mt-5 rounded-2xl border border-line p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <MapPin className="h-4 w-4 text-emerald" aria-hidden="true" /> Pickup location
                </h2>
                <p className="mt-2 text-sm font-semibold text-ink">{d.pickupAddress}</p>
                <p className="mt-0.5 text-xs text-muted">{d.pickupArea}, Karachi · Shared only with the organization whose request you accept</p>
              </div>

              {d.specialInstructions ? (
                <div className="mt-5 rounded-2xl border border-line bg-canvas p-4">
                  <h2 className="text-sm font-bold text-ink">Special instructions</h2>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{d.specialInstructions}</p>
                </div>
              ) : null}

              {d.moderationNote ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#F7CCCC] bg-[#FDECEC] p-4 text-sm text-[#8f2626]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p><strong className="font-semibold">Moderation note:</strong> {d.moderationNote}</p>
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Status timeline</h2>
            <ol className="mt-5 space-y-0">
              {timeline.map((step, index) => (
                <li key={step.key} className="relative flex gap-4 pb-5 last:pb-0">
                  {index < timeline.length - 1 ? <span className="absolute left-[13px] top-7 h-full w-px bg-line" aria-hidden="true" /> : null}
                  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint text-forest">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{step.label}</p>
                    <p className="text-xs text-muted">{formatDateTime(d[step.key])} · {relativeTime(d[step.key])}</p>
                  </div>
                </li>
              ))}
              {d.cancelledAt ? (
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canvas text-muted"><XCircle className="h-4 w-4" aria-hidden="true" /></span>
                  <div><p className="text-sm font-semibold text-ink">Cancelled</p><p className="text-xs text-muted">{formatDateTime(d.cancelledAt)}</p></div>
                </li>
              ) : null}
              {d.expiredAt ? (
                <li className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canvas text-muted"><Clock className="h-4 w-4" aria-hidden="true" /></span>
                  <div><p className="text-sm font-semibold text-ink">Expired</p><p className="text-xs text-muted">{formatDateTime(d.expiredAt)}</p></div>
                </li>
              ) : null}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Smart organization matching</h2>
                <p className="text-xs text-muted">Ranked by distance, capacity, food-type experience and pickup history</p>
              </div>
            </div>

            {!matches ? (
              <div className="mt-4">
                <p className="text-sm leading-relaxed text-muted">
                  See which verified welfare organizations are the best fit to collect this donation. The ranking is
                  calculated from the database. AI only adds a short explanation.
                </p>
                <Button variant="outline" className="mt-4 w-full" onClick={loadMatches} loading={matchesBusy}>
                  {!matchesBusy ? <Sparkles className="h-4 w-4" aria-hidden="true" /> : null}
                  Find best organizations
                </Button>
              </div>
            ) : matches.length === 0 ? (
              <p className="mt-4 rounded-xl border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">
                No verified organizations are available to match right now. New organizations are added after admin
                verification.
              </p>
            ) : (
              <>
                <ol className="mt-4 space-y-3">
                  {matches.map((m, index) => (
                    <li key={m.userId} className="rounded-xl border border-line p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-bold text-ink">
                            <span className="num flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-forest text-[11px] font-bold text-white">{index + 1}</span>
                            <span className="truncate">{m.orgName}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-muted">{m.area}, Karachi{m.distanceKm != null ? ` · ${m.distanceKm} km away` : ''}</p>
                        </div>
                        <span className="num shrink-0 rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-forest">{m.score}/100</span>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-canvas">
                        <div className="h-full rounded-full bg-emerald" style={{ width: `${m.score}%` }} />
                      </div>
                      <p className="mt-2 text-[12px] leading-relaxed text-muted">{m.reasons.join(' · ')}</p>
                    </li>
                  ))}
                </ol>

                {explanation ? (
                  <div className="mt-4 rounded-xl border border-emerald-100 bg-mint/60 p-4 text-[13px] leading-relaxed text-forest">
                    <p className="mb-1 flex items-center gap-1.5 font-bold"><Bot className="h-3.5 w-3.5" aria-hidden="true" /> AI explanation</p>
                    {explanation}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={explainWithAi} loading={explainBusy}>
                    {!explainBusy ? <Bot className="h-4 w-4" aria-hidden="true" /> : null}
                    Explain with AI
                  </Button>
                  <Button variant="ghost" size="sm" onClick={loadMatches} disabled={matchesBusy}>
                    {matchesBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    Refresh ranking
                  </Button>
                </div>
                {matchesError ? <p className="mt-3 rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] px-3 py-2 text-[12px] leading-relaxed text-[#7a5200]">{matchesError}</p> : null}
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Recommendations are a guide. Organizations still send a request that you approve or decline.
                </p>
              </>
            )}
            {!matches && matchesError ? <p className="mt-3 text-[12px] text-danger">{matchesError}</p> : null}
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Store className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Pickup progress
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {d.status === 'draft' && 'This donation is a draft. Publish it to make it visible to verified organizations.'}
              {d.status === 'available' && 'Your donation is live. You will be notified when an organization sends a request.'}
              {d.status === 'requested' && 'Organizations have requested this donation. Review them in Incoming Requests and accept one.'}
              {d.status === 'accepted' && 'A request was accepted. Open Pickup Status to mark the donation ready and get the one-time pickup code.'}
              {d.status === 'ready_for_pickup' && 'The donation is ready. Show the pickup code or QR to the organization at handover.'}
              {d.status === 'picked_up' && 'Pickup verified. Waiting for the organization to record the distribution.'}
              {d.status === 'completed' && 'This donation is complete. The pickup and distribution were verified.'}
              {d.status === 'cancelled' && 'This donation was cancelled.'}
              {d.status === 'rejected' && 'This listing was rejected by a FoodBridge admin.'}
              {d.status === 'expired' && 'The pickup window ended before the food was collected.'}
            </p>
            {['accepted', 'ready_for_pickup'].includes(d.status) ? (
              <Button href="/donor/pickups" className="mt-4 w-full">Open pickup status</Button>
            ) : null}
          </section>

          <p className="rounded-2xl border border-line bg-white px-4 py-3.5 text-[12px] leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Safety note:</strong> {SAFETY_DISCLAIMER}
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancelDonation}
        title="Cancel this donation?"
        description={`"${d.title}" will be closed. Any open or accepted requests will be cancelled and the organizations will be notified.`}
        confirmLabel="Yes, cancel donation"
        cancelLabel="Keep donation"
        tone="danger"
        loading={cancelling}
      />
    </div>
  );
}
