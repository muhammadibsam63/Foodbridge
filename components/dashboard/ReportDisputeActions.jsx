'use client';

import { useState } from 'react';
import { faFlag, faScaleBalanced } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';

/* Minimal report / dispute actions for a donation (FoodBridge 2.0).
   Report: any signed-in user -> POST /api/reports.
   Dispute: donor / accepted organization only (enforced server-side)
   -> POST /api/donations/:id/dispute. */
const DISPUTABLE = ['available', 'requested', 'accepted', 'ready_for_pickup', 'picked_up', 'completed'];
const CATEGORIES = [
  ['unsafe_food', 'Unsafe food'],
  ['misleading_listing', 'Misleading listing'],
  ['no_show', 'No-show'],
  ['harassment', 'Harassment'],
  ['fraud', 'Fraud'],
  ['spam', 'Spam'],
  ['other', 'Other'],
];

export default function ReportDisputeActions({ donationId, status, canDispute = false, onDisputed, className }) {
  const toast = useToast();
  const [mode, setMode] = useState('');
  const [category, setCategory] = useState('unsafe_food');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!donationId) return null;
  const showDispute = canDispute && DISPUTABLE.includes(status);

  async function submit(e) {
    e.preventDefault();
    if (text.trim().length < 10) {
      setError('Please write at least 10 characters so an administrator can review it.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'report') {
        const res = await apiFetch('/api/reports', {
          method: 'POST',
          body: { targetType: 'donation', targetId: String(donationId), category, description: text.trim() },
        });
        toast.success('Report submitted', res.message);
      } else {
        const res = await apiFetch(`/api/donations/${donationId}/dispute`, {
          method: 'POST',
          body: { reason: text.trim() },
        });
        toast.success('Dispute raised', res.message);
        onDisputed?.(res.donation);
      }
      setMode('');
      setText('');
    } catch (err) {
      const message = err.status === 401 ? 'Sign in first, then submit your report.' : err.message;
      setError(message);
      toast.error(mode === 'report' ? 'Could not submit report' : 'Could not raise dispute', message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cn('card p-5 sm:p-6', className)} aria-label="Report or dispute this donation">
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          aria-expanded={mode === 'report'}
          onClick={() => { setMode(mode === 'report' ? '' : 'report'); setError(''); }}
        >
          <Icon icon={faFlag} className="h-3.5 w-3.5" /> Report a problem
        </Button>
        {showDispute ? (
          <Button
            variant="outline"
            size="sm"
            aria-expanded={mode === 'dispute'}
            onClick={() => { setMode(mode === 'dispute' ? '' : 'dispute'); setError(''); }}
          >
            <Icon icon={faScaleBalanced} className="h-3.5 w-3.5" /> Raise a dispute
          </Button>
        ) : null}
        {status === 'disputed' ? (
          <span className="badge border-mutedred/40 bg-[#3A2622] text-[#D89A91]">Under dispute review</span>
        ) : null}
      </div>
      {mode ? (
        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode === 'report' ? (
            <Select id={`report-category-${donationId}`} label="Report category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          ) : null}
          <Textarea
            id={`${mode}-text-${donationId}`}
            label={mode === 'report' ? 'What happened?' : 'Why are you disputing this donation?'}
            rows={3}
            maxLength={mode === 'report' ? 1500 : 500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe the issue clearly for the administrator reviewing it."
          />
          {error ? <p className="text-sm font-medium text-[#D89A91]" role="alert">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={busy}>
              {mode === 'report' ? 'Submit report' : 'Raise dispute'}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setMode('')}>Cancel</Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
