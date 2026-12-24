'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  faArrowRight,
  faBoxOpen,
  faCalendarCheck,
  faCircleCheck,
  faCircleExclamation,
  faKey,
  faLocationDot,
  faQrcode,
  faRotateRight,
  faShieldHalved,
  faTruckFast,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime, timeUntil } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { Select, Spinner } from '@/components/ui/primitives';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, InfoTile } from '@/components/dashboard/blocks';

// Six-box one-time-code entry with paste and auto-advance.
function CodeBoxes({ value, onChange, disabled, invalid }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  function setDigit(index, digit) {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join('').replace(/\D/g, '').slice(0, 6));
  }

  function handleChange(index, raw) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      setDigit(index, '');
      return;
    }
    if (clean.length > 1) {
      onChange(clean.slice(0, 6));
      refs.current[Math.min(clean.length, 5)]?.focus();
      return;
    }
    setDigit(index, clean);
    if (index < 5) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      setDigit(index - 1, '');
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) refs.current[index + 1]?.focus();
  }

  return (
    <div className="flex justify-between gap-2 sm:justify-start sm:gap-2.5" role="group" aria-label="6-digit pickup code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => {
            e.preventDefault();
            const clean = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
            if (clean) {
              onChange(clean);
              refs.current[Math.min(clean.length, 5)]?.focus();
            }
          }}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of 6`}
          disabled={disabled}
          className={cn(
            'num h-14 w-full min-w-0 max-w-14 flex-1 rounded-2xl border-2 bg-white/10 text-center font-display text-2xl font-extrabold text-white caret-fresh outline-none backdrop-blur transition placeholder:text-white/25 focus:border-fresh focus:bg-white/15 focus:ring-4 focus:ring-fresh/20 disabled:opacity-50 sm:h-16 sm:text-[28px]',
            digit ? 'border-fresh/70' : 'border-white/20',
            invalid && 'border-danger/80'
          )}
          placeholder="•"
        />
      ))}
    </div>
  );
}

export default function VerifyPickup({ token = '', presetRequestId = '' }) {
  const router = useRouter();
  const toast = useToast();
  const autoRan = useRef(false);
  const { data, loading, error, reload } = useFetch('/api/pickups');

  const [selectedId, setSelectedId] = useState(presetRequestId);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [result, setResult] = useState(null);
  const [qrState, setQrState] = useState({ status: token ? 'loading' : 'idle', message: '' });

  const pickups = data?.pickups || [];
  const verifiable = pickups.filter((p) => p.status === 'active' || p.status === 'expired');
  const selected = verifiable.find((p) => p.requestId === selectedId) || null;
  const activeCount = verifiable.filter((p) => p.status === 'active').length;

  // QR link flow: /welfare/verify?token=… verifies automatically.
  useEffect(() => {
    if (!token || autoRan.current) return;
    autoRan.current = true;
    (async () => {
      try {
        const res = await apiFetch('/api/pickups/verify', { method: 'POST', body: { token } });
        setResult(res);
        setQrState({ status: 'done', message: '' });
        toast.success('Pickup verified', res.message);
      } catch (err) {
        setQrState({ status: 'error', message: err.message });
        toast.error('QR verification failed', err.message);
      }
    })();
  }, [token, toast]);

  async function submitCode(event) {
    event.preventDefault();
    setFormError('');
    const clean = code.replace(/\D/g, '');
    if (!selectedId) {
      setFormError('Choose the accepted donation you are collecting.');
      return;
    }
    if (clean.length !== 6) {
      setFormError('Enter the 6-digit pickup code shown by the donor.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/pickups/verify', { method: 'POST', body: { requestId: selectedId, code: clean } });
      setResult(res);
      setCode('');
      toast.success('Pickup verified', res.message);
      reload({ silent: true });
    } catch (err) {
      setFormError(err.message);
      toast.error('Verification failed', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function resetResult() {
    setResult(null);
    setSelectedId('');
    setCode('');
    setFormError('');
  }

  if (result) {
    return (
      <div>
        <PageHeader eyebrow="Pickup verification" title="Pickup verified" description="The handover is confirmed. Record the distribution to complete this donation." />
        <Stagger className="mx-auto max-w-2xl">
          <div className="card overflow-hidden text-center">
            <div className="bg-gradient-to-br from-forest via-emerald to-fresh px-6 py-9 text-white">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
                <Icon icon={faCircleCheck} className="h-8 w-8" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-white">{result.donation?.title || 'Donation'} collected</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/85">{result.message}</p>
            </div>
            <div className="p-6 sm:p-7">
              <dl className="grid gap-3 text-left sm:grid-cols-2">
                <InfoTile label="Verified at" value={formatDateTime(result.verifiedAt)} />
                <InfoTile label="Method" value={result.method === 'qr' ? 'QR code token' : '6-digit pickup code'} />
                <InfoTile label="Verified by" value={result.verifiedBy} />
                <div className="rounded-2xl border border-line bg-soft/60 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Donation status</p>
                  <p className="mt-1.5">
                    <StatusBadge status={result.donation?.status} />
                  </p>
                </div>
              </dl>
              <div className="mt-7 flex flex-wrap justify-center gap-2.5">
                <Button onClick={() => router.push('/welfare/distribution')} size="lg" className="min-h-12">
                  <Icon icon={faBoxOpen} className="h-4 w-4" />
                  Record distribution
                </Button>
                <Button variant="outline" onClick={resetResult} size="lg" className="min-h-12">
                  Verify another pickup
                </Button>
              </div>
              <p className="mt-4 text-xs text-muted">This pickup code is now used and cannot be verified again.</p>
            </div>
          </div>
        </Stagger>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Pickup verification"
        title="Pickup verification"
        description="Enter the 6-digit code shown by the donor, or open the donor's QR link. Each code works once and expires automatically."
      />

      {token ? (
        <div className="card mb-5 p-6">
          {qrState.status === 'loading' ? (
            <div className="flex items-center gap-3 text-sm font-medium text-muted" role="status">
              <Spinner className="h-5 w-5" />
              Verifying QR token…
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBEAE7] text-[#B23A2E]">
                  <Icon icon={faCircleExclamation} className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">QR verification failed</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{qrState.message || 'This QR token is not valid.'}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="min-h-10 shrink-0" onClick={() => router.replace('/welfare/verify')}>
                Enter code manually
              </Button>
            </div>
          )}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        {/* Scanner-style verification panel */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-900 via-forest to-emerald p-6 text-white shadow-lift sm:p-7">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fresh/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-mint/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow !text-emerald-50">
                  <Icon icon={faQrcode} className="h-3.5 w-3.5" /> Secure handover
                </p>
                <h2 className="mt-2 font-display text-[22px] font-extrabold leading-tight text-white">Enter the pickup code</h2>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-white/75">
                  Select the donation you are collecting, then type the 6-digit code shown on the donor&apos;s Pickup
                  Status screen.
                </p>
              </div>
              <span className="relative hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 backdrop-blur sm:flex" aria-hidden="true">
                <Icon icon={faQrcode} className="h-8 w-8 text-emerald-50" />
                <span className="absolute inset-x-2 top-1/2 h-0.5 animate-pulseSoft rounded bg-fresh" />
              </span>
            </div>

            <form onSubmit={submitCode} className="mt-6 space-y-5" noValidate>
              <div>
                <label htmlFor="verify-donation" className="mb-1.5 block text-sm font-medium text-white">
                  Accepted donation
                </label>
                <Select
                  id="verify-donation"
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    setFormError('');
                  }}
                  className="border-white/20 bg-white/10 text-white shadow-none hover:border-white/40 focus:border-fresh focus:ring-fresh/20 [&_option]:text-ink"
                >
                  <option value="">Select the donation you are collecting</option>
                  {verifiable.map((p) => (
                    <option key={p.requestId} value={p.requestId}>
                      {p.donation?.title} — {p.donation?.pickupArea} {p.status === 'expired' ? '(code expired)' : '(ready)'}
                    </option>
                  ))}
                </Select>
                {selected ? (
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald-50" />
                      {selected.donation?.pickupAddress || selected.donation?.pickupArea}
                    </span>
                    {selected.expiresAt && selected.status === 'active' ? (
                      <span>Code valid until {formatShortDateTime(selected.expiresAt)} · {timeUntil(selected.expiresAt)}</span>
                    ) : null}
                    {selected.status === 'expired' ? <span className="font-semibold text-[#A9DCC2]">This code expired — ask the donor for a new one.</span> : null}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="mb-2 flex items-center gap-2 text-sm font-medium text-white">
                  <Icon icon={faKey} className="h-4 w-4 text-emerald-50" />
                  6-digit pickup code
                  <span className="num ml-auto text-xs font-semibold text-white/60">{code.length}/6</span>
                </p>
                <CodeBoxes
                  value={code}
                  onChange={(next) => {
                    setCode(next);
                    setFormError('');
                  }}
                  disabled={submitting}
                  invalid={!!formError}
                />
                <p className="mt-2.5 text-xs leading-relaxed text-white/65">
                  The donor sees this code in their Pickup Status page. Ask them to read it aloud at handover. You can
                  also paste the full code.
                </p>
              </div>

              {formError ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-danger/50 bg-danger/15 px-4 py-3.5 text-sm leading-relaxed text-white" role="alert">
                  <Icon icon={faCircleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{formError}</p>
                </div>
              ) : null}

              <Button
                type="submit"
                loading={submitting}
                className="min-h-12 w-full !bg-graphite !text-softemerald shadow-lift hover:!bg-mint"
                size="lg"
                disabled={!verifiable.length}
              >
                {!submitting ? <Icon icon={faShieldHalved} className="h-4 w-4" /> : null}
                {submitting ? 'Verifying…' : 'Verify pickup'}
              </Button>
              <p className="text-center text-xs leading-relaxed text-white/65">
                After verification the code stops working, and the donation moves to &quot;Picked up&quot;.
              </p>
            </form>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Icon icon={faTruckFast} className="h-[18px] w-[18px] text-emerald" />
              Ready for pickup
              {activeCount > 0 ? <Badge tone="green">{activeCount}</Badge> : null}
            </h2>
            <button
              type="button"
              onClick={() => reload()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-emerald transition hover:bg-mint/60 hover:text-softemerald active:scale-95"
            >
              <Icon icon={faRotateRight} className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {loading ? (
            <PageLoader label="Loading pickups…" />
          ) : error ? (
            <ErrorCard message={error} onRetry={() => reload()} />
          ) : verifiable.length === 0 ? (
            <EmptyState
              icon={faQrcode}
              title="Nothing ready to verify"
              description="When a donor marks your accepted donation ready for pickup, it appears here with its pickup window and address."
              action={
                <Button href="/welfare/pickups" variant="outline">
                  Open pickup management
                </Button>
              }
            />
          ) : (
            <Stagger depKey={verifiable.map((p) => p.requestId).join(',')} className="space-y-3" stagger={0.05}>
              {verifiable.map((p) => {
                const d = p.donation;
                const isSelected = p.requestId === selectedId;
                const expired = p.status === 'expired';
                return (
                  <button
                    key={p.requestId}
                    type="button"
                    onClick={() => {
                      setSelectedId(p.requestId);
                      setFormError('');
                    }}
                    className={cn(
                      'card flex min-h-[88px] w-full items-start gap-3.5 p-4 text-left transition active:scale-[0.99]',
                      isSelected ? 'border-emerald shadow-lift ring-2 ring-emerald/15' : 'hover:-translate-y-0.5 hover:border-emerald/40 hover:shadow-lift'
                    )}
                    aria-pressed={isSelected}
                  >
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                      <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="56px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-bold text-ink">{d?.title}</span>
                        {expired ? <Badge tone="amber">Code expired</Badge> : <Badge tone="green">Ready</Badge>}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}` : ''}
                      </span>
                      <span className="mt-1.5 block text-xs leading-relaxed text-muted">
                        <Icon icon={faLocationDot} className="mr-1 inline h-3.5 w-3.5 text-emerald" />
                        {d?.pickupAddress || 'Address available after acceptance'}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">
                        <Icon icon={faCalendarCheck} className="mr-1 inline h-3.5 w-3.5 text-emerald" />
                        {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : ''}
                        {!expired && p.expiresAt ? ` · code valid until ${formatShortDateTime(p.expiresAt)}` : ''}
                      </span>
                      {expired ? (
                        <span className="mt-2 block text-[11px] font-medium text-[#96690F]">
                          Code expired. Ask the donor to generate a new code.
                        </span>
                      ) : null}
                      {isSelected ? (
                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald">
                          <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Selected for verification
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </Stagger>
          )}

          <div className="card mt-4 flex items-start gap-3 p-4 text-[13px] leading-relaxed text-muted">
            <span className="icon-tile !h-9 !w-9 !rounded-xl">
              <Icon icon={faQrcode} className="h-4 w-4" />
            </span>
            <p>
              <strong className="font-semibold text-ink">QR handover:</strong> ask the donor to show their QR code and scan
              it with a phone camera. It opens this page with a one-time token and verifies automatically. The token
              belongs to your organization and works once.
            </p>
          </div>

          <Link
            href="/welfare/distribution"
            className="group mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald transition hover:text-softemerald"
          >
            Need to record a distribution for a picked-up donation?
            <Icon icon={faArrowRight} className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </section>
      </div>
    </div>
  );
}
