'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  faArrowLeft,
  faBoxOpen,
  faCalendarCheck,
  faCircleCheck,
  faCircleXmark,
  faClock,
  faInbox,
  faLocationDot,
  faPen,
  faRobot,
  faRotateRight,
  faShieldHalved,
  faStore,
  faTemperatureHalf,
  faTrashCan,
  faTriangleExclamation,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, categoryLabel, SAFETY_DISCLAIMER, STORAGE_MAP, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, relativeTime, timeUntil } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import SafetyPanel from '@/components/public/SafetyPanel';
import ReportDisputeActions from '@/components/dashboard/ReportDisputeActions';
import ExpiryChip from '@/components/public/ExpiryChip';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, InfoTile, ProgressSteps, SectionCard } from '@/components/dashboard/blocks';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import FoodImage from '@/components/ui/FoodImage';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/primitives';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const CANCELLABLE = ['draft', 'available', 'requested', 'accepted', 'ready_for_pickup'];

const TIMELINE = [
  { key: 'createdAt', label: 'Listed' },
  { key: 'acceptedAt', label: 'Request accepted' },
  { key: 'readyAt', label: 'Ready for pickup' },
  { key: 'pickedUpAt', label: 'Pickup verified' },
  { key: 'completedAt', label: 'Distribution recorded' },
];

const STATUS_NOTES = {
  draft: 'This donation is a draft. Publish it to make it visible to verified organizations.',
  available: 'Your donation is live. You will be notified when an organization sends a request.',
  requested: 'Organizations have requested this donation. Review them in Incoming Requests and accept one.',
  accepted: 'A request was accepted. Open Pickup Status to mark the donation ready and get the one-time pickup code.',
  ready_for_pickup: 'The donation is ready. Show the pickup code or QR to the organization at handover.',
  picked_up: 'Pickup verified. Waiting for the organization to record the distribution.',
  completed: 'This donation is complete. The pickup and distribution were verified.',
  cancelled: 'This donation was cancelled.',
  rejected: 'This listing was rejected by a FoodBridge admin.',
  expired: 'The pickup window ended before the food was collected.',
};

function progressSteps(d) {
  const closed = ['cancelled', 'rejected', 'expired'].includes(d.status);
  let seenTodo = false;
  return TIMELINE.map((step) => {
    const at = d[step.key];
    if (at) return { label: step.label, state: 'done', at: formatDateTime(at) };
    if (closed) return { label: step.label, state: 'todo' };
    if (!seenTodo) {
      seenTodo = true;
      return { label: step.label, state: 'current' };
    }
    return { label: step.label, state: 'todo' };
  });
}

export default function DonorDonationDetailPage() {
  const { id } = useParams();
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
      toast.success('Matches updated', 'Organizations are ranked from real distance, capacity and history data.');
    } catch (err) {
      setMatchesError(err.message);
      toast.error('Could not load matches', err.message);
    } finally {
      setMatchesBusy(false);
    }
  }, [id, toast]);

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
      else toast.success('AI explanation ready');
    } catch (err) {
      setMatchesError(err.message);
      toast.error('AI explanation is not available', err.message);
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

  if (loading) {
    return (
      <div>
        <Skeleton className="mb-4 h-5 w-44" />
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="card overflow-hidden">
            <Skeleton className="aspect-[16/8] w-full rounded-none" />
            <div className="space-y-3 p-6">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          </div>
          <div className="card h-72 p-6">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.donation) {
    return (
      <div>
        <PageHeader eyebrow="Donation details" title="Donation details" />
        <ErrorCard message={error || 'Donation not found.'} onRetry={() => reload()} backHref="/donor/donations" backLabel="Back to my donations" />
      </div>
    );
  }

  const d = data.donation;
  const isLive = Date.now() < new Date(d.pickupWindowEnd).getTime();

  return (
    <div>
      <Link href="/donor/donations" className="group mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald">
        <Icon icon={faArrowLeft} className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        Back to my donations
      </Link>

      <PageHeader eyebrow="Donation details" title={d.title} description={STATUS_NOTES[d.status]}>
        <StatusBadge status={d.status} />
        {d.status === 'draft' || d.status === 'available' ? (
          <Button href={`/donor/donations/${d._id}/edit`} variant="outline" className="min-h-11">
            <Icon icon={faPen} className="h-4 w-4" />
            Edit
          </Button>
        ) : null}
        {CANCELLABLE.includes(d.status) ? (
          <Button variant="dangerSoft" className="min-h-11" onClick={() => setCancelOpen(true)}>
            <Icon icon={faTrashCan} className="h-4 w-4" />
            Cancel donation
          </Button>
        ) : null}
        <Button href="/donor/requests" className="min-h-11">
          <Icon icon={faInbox} className="h-4 w-4" />
          Incoming requests{d.requestsCount ? ` (${d.requestsCount})` : ''}
        </Button>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <Stagger className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative aspect-[16/8] bg-emerald-50">
              <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="(max-width: 1280px) 100vw, 720px" priority />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-forest-900/55 to-transparent" aria-hidden="true" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone="dark" className="bg-forest/90 backdrop-blur">
                  {categoryLabel(d.category)}
                </Badge>
                {isLive && ['available', 'requested'].includes(d.status) ? <ExpiryChip endsAt={d.expiryAt || d.pickupWindowEnd} /> : null}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <Icon icon={faBoxOpen} className="h-3.5 w-3.5" />
                  {formatQuantity(d.quantity, unitLabel(d.quantityUnit))}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <Icon icon={faLocationDot} className="h-3.5 w-3.5" />
                  {d.pickupArea}, Karachi
                </span>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{d.description}</p>
              {d.descriptionAiGenerated ? (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-medium text-muted">
                  <Icon icon={faRobot} className="h-3.5 w-3.5 text-emerald" /> AI draft reviewed by you
                </p>
              ) : null}

              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                <InfoTile icon={faBoxOpen} label="Quantity" value={formatQuantity(d.quantity, unitLabel(d.quantityUnit))} />
                <InfoTile icon={faTemperatureHalf} label="Storage" value={STORAGE_MAP[d.storageConditions]} />
                <InfoTile icon={faClock} label="Prepared" value={formatDateTime(d.preparationAt)} sub={relativeTime(d.preparationAt)} />
                <InfoTile
                  icon={faCalendarCheck}
                  label="Pickup window"
                  value={`${formatDateTime(d.pickupWindowStart)} → ${formatDateTime(d.pickupWindowEnd)}`}
                  sub={isLive ? timeUntil(d.pickupWindowEnd) : 'Window closed'}
                />
              </dl>

              <SafetyPanel donation={d} className="mt-4 shadow-none" />
              <ReportDisputeActions donationId={d._id} status={d.status} canDispute onDisputed={() => reload()} className="mt-4 shadow-none" />

              <div className="mt-4 rounded-2xl border border-line bg-soft/50 p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Icon icon={faLocationDot} className="h-4 w-4 text-emerald" /> Pickup location
                </h2>
                <p className="mt-2 text-sm font-semibold text-ink">{d.pickupAddress}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {d.pickupArea}, Karachi · Shared only with the organization whose request you accept
                </p>
              </div>

              {d.specialInstructions ? (
                <div className="mt-4 rounded-2xl border border-line bg-canvas p-4">
                  <h2 className="text-sm font-bold text-ink">Special instructions</h2>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{d.specialInstructions}</p>
                </div>
              ) : null}

              {d.moderationNote ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] p-4 text-sm leading-relaxed text-[#B23A2E]">
                  <Icon icon={faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    <strong className="font-semibold">Moderation note:</strong> {d.moderationNote}
                  </p>
                </div>
              ) : null}
            </div>
          </section>

          <SectionCard title="Status timeline" description="From listing to recorded distribution">
            <ProgressSteps steps={progressSteps(d)} />
            {d.cancelledAt || d.expiredAt ? (
              <p className="mt-4 flex items-center gap-2 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] text-muted">
                <Icon icon={d.cancelledAt ? faCircleXmark : faClock} className="h-4 w-4 shrink-0" />
                {d.cancelledAt ? `Cancelled ${formatDateTime(d.cancelledAt)}` : `Expired ${formatDateTime(d.expiredAt)}`}
              </p>
            ) : null}
            <ol className="mt-5 space-y-0">
              {TIMELINE.filter((step) => d[step.key]).map((step, index, arr) => (
                <li key={step.key} className="relative flex gap-4 pb-5 last:pb-0">
                  {index < arr.length - 1 ? <span className="absolute left-[13px] top-7 h-full w-px bg-line" aria-hidden="true" /> : null}
                  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint text-softemerald">
                    <Icon icon={faCircleCheck} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{step.label}</p>
                    <p className="text-xs text-muted">
                      {formatDateTime(d[step.key])} · {relativeTime(d[step.key])}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>
        </Stagger>

        <Stagger className="space-y-6">
          <SectionCard
            icon={faWandMagicSparkles}
            title="Smart organization matching"
            description="Ranked by distance, capacity, food-type experience and pickup history"
          >
            {!matches ? (
              <div>
                <p className="text-sm leading-relaxed text-muted">
                  See which verified welfare organizations are the best fit to collect this donation. The ranking is
                  calculated from the database. AI only adds a short explanation.
                </p>
                <Button variant="outline" className="mt-4 min-h-11 w-full" onClick={loadMatches} loading={matchesBusy}>
                  {!matchesBusy ? <Icon icon={faWandMagicSparkles} className="h-4 w-4" /> : null}
                  {matchesBusy ? 'Finding organizations…' : 'Find best organizations'}
                </Button>
              </div>
            ) : matches.length === 0 ? (
              <p className="rounded-2xl border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">
                No verified organizations are available to match right now. New organizations are added after admin
                verification.
              </p>
            ) : (
              <>
                <ol className="space-y-3">
                  {matches.map((m, index) => (
                    <li key={m.userId} className="rounded-2xl border border-line p-4 transition hover:border-emerald/30 hover:bg-soft/50">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-bold text-ink">
                            <span
                              className={cn(
                                'num flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white',
                                index === 0 ? 'bg-gradient-to-br from-forest to-fresh' : 'bg-muted/70'
                              )}
                            >
                              {index + 1}
                            </span>
                            <span className="truncate">{m.orgName}</span>
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {m.area}, Karachi{m.distanceKm != null ? ` · ${m.distanceKm} km away` : ''}
                          </p>
                        </div>
                        <span className="num shrink-0 rounded-full bg-mint px-2.5 py-1 text-xs font-extrabold text-softemerald">{m.score}/100</span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-soft">
                        <div className="h-full rounded-full bg-gradient-to-r from-forest to-fresh transition-[width] duration-700" style={{ width: `${m.score}%` }} />
                      </div>
                      <p className="mt-2 text-[12px] leading-relaxed text-muted">{m.reasons.join(' · ')}</p>
                    </li>
                  ))}
                </ol>

                {explanation ? (
                  <div className="mt-4 rounded-2xl border border-emerald-100 bg-mint/60 p-4 text-[13px] leading-relaxed text-softemerald">
                    <p className="mb-1 flex items-center gap-1.5 font-bold">
                      <Icon icon={faRobot} className="h-3.5 w-3.5" /> AI explanation
                    </p>
                    {explanation}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="min-h-10" onClick={explainWithAi} loading={explainBusy}>
                    {!explainBusy ? <Icon icon={faRobot} className="h-4 w-4" /> : null}
                    {explainBusy ? 'Explaining…' : 'Explain with AI'}
                  </Button>
                  <Button variant="ghost" size="sm" className="min-h-10" onClick={loadMatches} disabled={matchesBusy}>
                    {matchesBusy ? <Spinner className="h-4 w-4" /> : <Icon icon={faRotateRight} className="h-4 w-4" />}
                    Refresh ranking
                  </Button>
                </div>
                {matchesError ? (
                  <p className="mt-3 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#96690F]">{matchesError}</p>
                ) : null}
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Recommendations are a guide. Organizations still send a request that you approve or decline.
                </p>
              </>
            )}
            {!matches && matchesError ? <p className="mt-3 text-[13px] font-medium text-danger">{matchesError}</p> : null}
          </SectionCard>

          <SectionCard icon={faStore} title="Pickup progress" description="What happens next">
            <p className="text-sm leading-relaxed text-muted">{STATUS_NOTES[d.status]}</p>
            {['accepted', 'ready_for_pickup'].includes(d.status) ? (
              <Button href="/donor/pickups" className="mt-4 min-h-11 w-full">
                Open pickup status
              </Button>
            ) : null}
            {d.status === 'requested' ? (
              <Button href="/donor/requests" className="mt-4 min-h-11 w-full">
                Review incoming requests
              </Button>
            ) : null}
            {d.status === 'draft' ? (
              <Button href={`/donor/donations/${d._id}/edit`} className="mt-4 min-h-11 w-full">
                Edit and publish draft
              </Button>
            ) : null}
          </SectionCard>

          <p className="flex items-start gap-2.5 rounded-2xl border border-line bg-graphite px-4 py-3.5 text-[12px] leading-relaxed text-muted">
            <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            <span>
              <strong className="font-semibold text-ink">Safety note:</strong> {SAFETY_DISCLAIMER}
            </span>
          </p>
        </Stagger>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancelDonation}
        title="Cancel this donation?"
        description={`"${d.title}" will be closed. Any open or accepted requests will be cancelled and the organizations will be notified.`}
        confirmLabel={cancelling ? 'Cancelling…' : 'Yes, cancel donation'}
        cancelLabel="Keep donation"
        tone="danger"
        loading={cancelling}
      />
    </div>
  );
}
