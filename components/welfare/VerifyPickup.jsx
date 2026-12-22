'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  MapPin,
  PackageCheck,
  QrCode,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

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

  // QR link flow: /welfare/verify?token=... verifies automatically.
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
        <PageHeader eyebrow="Pickup verification" title="Pickup verified" />
        <div className="card mx-auto max-w-2xl p-7 text-center sm:p-9">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-mint text-forest">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-extrabold text-ink">{result.donation?.title || 'Donation'} collected</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{result.message}</p>

          <dl className="mx-auto mt-6 grid max-w-md gap-3 text-left text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Verified at</dt>
              <dd className="mt-1 font-semibold text-ink">{formatDateTime(result.verifiedAt)}</dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Method</dt>
              <dd className="mt-1 font-semibold text-ink">{result.method === 'qr' ? 'QR code token' : '6-digit pickup code'}</dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Verified by</dt>
              <dd className="mt-1 font-semibold text-ink">{result.verifiedBy}</dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Donation status</dt>
              <dd className="mt-1"><StatusBadge status={result.donation?.status} /></dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => router.push('/welfare/distribution')}>
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
              Record distribution
            </Button>
            <Button variant="outline" onClick={resetResult}>
              Verify another pickup
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted">This pickup code is now used and cannot be verified again.</p>
        </div>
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
            <div className="flex items-center gap-3 text-sm text-muted">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald" aria-hidden="true" />
              Verifying QR token…
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECEC] text-[#B42E2E]">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">QR verification failed</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{qrState.message || 'This QR token is not valid.'}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => router.replace('/welfare/verify')}>Enter code manually</Button>
            </div>
          )}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <KeyRound className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
            Enter the pickup code
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Select the donation you are collecting, then type the 6-digit code shown on the donor&apos;s Pickup Status screen.
          </p>

          <form onSubmit={submitCode} className="mt-5 space-y-5" noValidate>
            <div>
              <label htmlFor="verify-donation" className="field-label">Accepted donation</label>
              <select id="verify-donation" value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setFormError(''); }} className="field-input">
                <option value="">Select the donation you are collecting</option>
                {verifiable.map((p) => (
                  <option key={p.requestId} value={p.requestId}>
                    {p.donation?.title} — {p.donation?.pickupArea} {p.status === 'expired' ? '(code expired)' : '(ready)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="verify-code" className="field-label">6-digit pickup code</label>
              <input
                id="verify-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="••••••"
                className={`field-input num text-center font-display text-2xl font-extrabold tracking-[0.4em] ${formError ? 'field-input-error' : ''}`}
                aria-invalid={!!formError}
              />
              <p className="field-hint">The donor sees this code in their Pickup Status page. Ask them to read it aloud at handover.</p>
            </div>

            {formError ? (
              <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            ) : null}

            <Button type="submit" loading={submitting} className="w-full" size="lg" disabled={!verifiable.length}>
              {!submitting ? <ShieldCheck className="h-4 w-4" aria-hidden="true" /> : null}
              Verify pickup
            </Button>
            <p className="text-center text-xs leading-relaxed text-muted">
              After verification the code stops working, and the donation moves to &quot;Picked up&quot;.
            </p>
          </form>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <QrCode className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Ready for pickup
              {activeCount > 0 ? <Badge tone="green">{activeCount}</Badge> : null}
            </h2>
            <button type="button" onClick={() => reload()} className="text-[13px] font-semibold text-emerald hover:text-forest">Refresh</button>
          </div>

          {loading ? (
            <PageLoader label="Loading pickups…" />
          ) : error ? (
            <div className="card p-8 text-center">
              <p className="text-sm text-danger">{error}</p>
              <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
            </div>
          ) : verifiable.length === 0 ? (
            <EmptyState
              icon={ScanLine}
              title="Nothing ready to verify"
              description="When a donor marks your accepted donation ready for pickup, it appears here with its pickup window and address."
              action={<Button href="/welfare/pickups" variant="outline">Open pickup management</Button>}
            />
          ) : (
            <ul className="space-y-3">
              {verifiable.map((p) => {
                const d = p.donation;
                const isSelected = p.requestId === selectedId;
                const expired = p.status === 'expired';
                return (
                  <li key={p.requestId}>
                    <button
                      type="button"
                      onClick={() => { setSelectedId(p.requestId); setFormError(''); }}
                      className={`card flex w-full items-start gap-3.5 p-4 text-left transition ${isSelected ? 'border-emerald ring-2 ring-emerald/15' : 'hover:border-emerald/40'}`}
                      aria-pressed={isSelected}
                    >
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                        <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="56px" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-ink">{d?.title}</span>
                          {expired ? <Badge tone="amber">Code expired</Badge> : <Badge tone="green">Ready</Badge>}
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}` : ''}
                        </span>
                        <span className="mt-1.5 block text-xs text-muted">
                          <MapPin className="mr-1 inline h-3.5 w-3.5 text-emerald" aria-hidden="true" />
                          {d?.pickupAddress || 'Address available after acceptance'}
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          <CalendarClock className="mr-1 inline h-3.5 w-3.5 text-emerald" aria-hidden="true" />
                          {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : ''}
                          {!expired && p.expiresAt ? ` · code valid until ${formatShortDateTime(p.expiresAt)}` : ''}
                        </span>
                        {expired ? (
                          <span className="mt-2 block text-[11px] font-medium text-[#8A5A00]">
                            Code expired. Ask the donor to generate a new code.
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="card mt-4 flex items-start gap-3 p-4 text-[13px] leading-relaxed text-muted">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
            <p>
              <strong className="font-semibold text-ink">QR handover:</strong> ask the donor to show their QR code and scan
              it with a phone camera. It opens this page with a one-time token and verifies automatically. The token
              belongs to your organization and works once.
            </p>
          </div>

          <Link href="/welfare/distribution" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:text-forest">
            Need to record a distribution for a picked-up donation?
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
