'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryLabel } from '@/lib/constants';
import { formatDate, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const STATUS_TABS = [
  { value: 'pending', label: 'Pending review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

function OrgDetails({ org }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 text-[13px] sm:grid-cols-2">
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><User className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Contact person</span>{org.contactPerson}</span></p>
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</span>{org.phone}</span></p>
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Address</span>{org.address}, {org.area}, Karachi</span></p>
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Capacity &amp; transport</span>{org.capacityPerDay} meals/day · {org.vehicleType || 'Transport not specified'}</span></p>
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Registration no.</span>{org.regNumber}</span></p>
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span className="min-w-0 break-all"><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Account</span>{org.accountName} · {org.accountEmail}</span></p>
      </div>

      {org.website ? (
        <a href={org.website} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5 text-sm">
          <Globe className="h-4 w-4" aria-hidden="true" /> {org.website}
        </a>
      ) : null}

      <div>
        <h3 className="text-sm font-bold text-ink">About the organization</h3>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{org.description}</p>
      </div>

      <div>
        <h3 className="text-sm font-bold text-ink">Food types handled</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {org.foodTypes.map((type) => (
            <Badge key={type} tone="mint">{categoryLabel(type)}</Badge>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-ink">Supporting documents</h3>
        {org.documents?.length ? (
          <ul className="mt-2 space-y-2">
            {org.documents.map((doc, index) => (
              <li key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px]">
                <span className="font-medium text-ink">{doc.name || `Document ${index + 1}`}</span>
                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="link break-all">Open document link</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 rounded-xl border border-dashed border-line bg-canvas px-3.5 py-3 text-[13px] text-muted">
            No document links were submitted. Ask the organization to add documents to its profile if you need them before deciding.
          </p>
        )}
      </div>
    </div>
  );
}

export default function AdminVerificationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const { data, loading, error, reload } = useFetch(`/api/admin/organizations?status=${tab}&limit=30&page=1`);
  const [review, setReview] = useState(null); // { org, action }
  const [note, setNote] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(null);

  const organizations = data?.organizations || [];

  function openReview(org, action) {
    setReview({ org, action });
    setNote('');
    setDialogError('');
  }

  async function submitReview() {
    if (!review) return;
    setDialogError('');
    if (review.action === 'reject' && note.trim().length < 5) {
      setDialogError('Explain why the application was rejected (at least 5 characters). The organization receives this note.');
      return;
    }
    setWorking(true);
    try {
      const res = await apiFetch(`/api/admin/organizations/${review.org._id}/review`, {
        method: 'POST',
        body: { action: review.action, note: note.trim() },
      });
      toast.success(review.action === 'approve' ? 'Organization approved' : 'Application rejected', res.message);
      setReview(null);
      setConfirmApprove(null);
      reload({ silent: true });
    } catch (err) {
      setDialogError(err.fields?.note || err.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Verification"
        title="Organization verification"
        description="Review welfare organization applications. Only approved organizations can request food and verify pickups. Both decisions notify the organization."
      />

      <Tabs tabs={STATUS_TABS} value={tab} onChange={(value) => { setTab(value); setReview(null); }} className="mb-5 w-full sm:w-fit" />

      {loading ? (
        <CardsSkeleton count={3} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={tab === 'pending' ? 'No applications waiting for review' : tab === 'approved' ? 'No approved organizations yet' : 'No rejected applications'}
          description={
            tab === 'pending'
              ? 'New welfare organization applications appear here. Applicants are notified when you approve or reject them.'
              : tab === 'approved'
                ? 'Approved organizations are listed here with their registration details.'
                : 'Rejected applications stay here so you can check what was decided.'
          }
        />
      ) : (
        <div className="space-y-4">
          {organizations.map((org) => (
            <article key={org._id} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-[18px] font-bold text-ink">{org.orgName}</h3>
                    <Badge tone={org.verificationStatus === 'approved' ? 'green' : org.verificationStatus === 'rejected' ? 'red' : 'amber'}>{org.verificationStatus}</Badge>
                    {org.accountStatus === 'suspended' ? <Badge tone="red">Account suspended</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {org.area}, Karachi · Reg. {org.regNumber} · Submitted {formatDate(org.submittedAt || org.createdAt)} ({relativeTime(org.submittedAt || org.createdAt)})
                  </p>
                  <p className="mt-1.5 text-[13px] text-ink/85">
                    {org.contactPerson} · {org.phone} · {org.capacityPerDay} meals/day
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {org.foodTypes.map((type) => (
                      <Badge key={type} tone="slate">{categoryLabel(type)}</Badge>
                    ))}
                  </div>
                  {org.verificationNote ? (
                    <p className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                      <span className="font-semibold text-ink">Review note: </span>{org.verificationNote}
                    </p>
                  ) : null}
                </div>

                {org.verificationStatus === 'pending' ? (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button size="sm" onClick={() => setConfirmApprove(org)}>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Approve
                    </Button>
                    <Button size="sm" variant="dangerSoft" onClick={() => openReview(org, 'reject')}>
                      <XCircle className="h-4 w-4" aria-hidden="true" /> Reject
                    </Button>
                  </div>
                ) : (
                  <div className="text-right text-xs text-muted">
                    {org.reviewedAt ? <p>Reviewed {formatDate(org.reviewedAt)}</p> : null}
                    <p className="mt-0.5">{org.completedPickups ?? 0} completed pickups</p>
                  </div>
                )}
              </div>

              <details className="group mt-4 rounded-xl border border-line bg-canvas/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink">
                  View full application details
                  <span className="text-xs font-medium text-emerald group-open:hidden">Show</span>
                  <span className="hidden text-xs font-medium text-emerald group-open:inline">Hide</span>
                </summary>
                <div className="border-t border-line p-4">
                  <OrgDetails org={org} />
                </div>
              </details>
            </article>
          ))}
        </div>
      )}

      {/* Approve: confirm dialog. Note is optional. */}
      <ConfirmDialog
        open={!!confirmApprove}
        onClose={() => { if (!working) { setConfirmApprove(null); setDialogError(''); } }}
        onConfirm={() => { setConfirmApprove(null); openReview(confirmApprove, 'approve'); }}
        title={`Approve ${confirmApprove?.orgName || 'this organization'}?`}
        description="The organization will be able to browse and request donations, and verify pickups. You can add an optional note on the next step."
        confirmLabel="Continue"
      />

      {/* Reject: modal with required note. */}
      <Modal
        open={!!review && review.action === 'reject'}
        onClose={() => (!working ? setReview(null) : null)}
        title={`Reject application from ${review?.org?.orgName || ''}`}
        description="The organization keeps its account and can update its profile and resubmit for review. Tell them what to fix."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setReview(null)} disabled={working}>Cancel</Button>
            <Button variant="danger" onClick={submitReview} loading={working}>
              {!working ? <XCircle className="h-4 w-4" aria-hidden="true" /> : null}
              Reject application
            </Button>
          </>
        }
      >
        {review ? (
          <div className="mb-4 rounded-2xl border border-line bg-canvas p-4">
            <OrgDetails org={review.org} />
          </div>
        ) : null}
        {dialogError ? (
          <p className="mb-3 flex items-start gap-2 rounded-lg bg-[#FDECEC] px-3 py-2 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {dialogError}
          </p>
        ) : null}
        <label htmlFor="reject-note" className="field-label">Reason for rejection *</label>
        <textarea
          id="reject-note"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field-input resize-none"
          placeholder="e.g. Registration number could not be verified. Add a link to your registration certificate and resubmit."
        />
        <p className="field-hint">The organization sees this note in its notification and on its profile page.</p>
      </Modal>

      {/* Approve: modal with optional note (opened after the confirm dialog). */}
      <Modal
        open={!!review && review.action === 'approve'}
        onClose={() => (!working ? setReview(null) : null)}
        title={`Approve ${review?.org?.orgName || 'this organization'}?`}
        description="Check the application details before you approve. The organization is notified immediately."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setReview(null)} disabled={working}>Back</Button>
            <Button onClick={submitReview} loading={working}>
              {!working ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
              Approve organization
            </Button>
          </>
        }
      >
        {review ? (
          <div className="mb-4 rounded-2xl border border-line bg-canvas p-4">
            <OrgDetails org={review.org} />
          </div>
        ) : null}
        {dialogError ? (
          <p className="mb-3 flex items-start gap-2 rounded-lg bg-[#FDECEC] px-3 py-2 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {dialogError}
          </p>
        ) : null}
        <label htmlFor="approve-note" className="field-label">Note to the organization <span className="font-normal text-muted">(optional)</span></label>
        <textarea
          id="approve-note"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field-input resize-none"
          placeholder="e.g. Verified over the phone with your office. Welcome to FoodBridge."
        />
      </Modal>
    </div>
  );
}
