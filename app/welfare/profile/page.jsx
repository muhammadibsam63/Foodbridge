'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  FileText,
  MailCheck,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { welfareProfileUpdateSchema } from '@/lib/validation';
import { AREA_NAMES, CATEGORIES, CATEGORY_VALUES, VEHICLE_TYPES } from '@/lib/constants';
import { formatDate } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';

const formSchema = welfareProfileUpdateSchema.extend({
  foodTypes: z.preprocess(
    (v) => (Array.isArray(v) ? v : []),
    z.array(z.enum(CATEGORY_VALUES)).min(1, 'Select at least one food type you can handle.')
  ),
  documents: z.any().optional(),
});

function VerificationCard({ org }) {
  const meta = {
    approved: { tone: 'green', title: 'Organization verified', text: 'Your organization can browse and request donations. The verification badge is shown to donors.', icon: BadgeCheck },
    pending: { tone: 'amber', title: 'Waiting for admin review', text: 'An admin is reviewing your application. You can prepare your profile in the meantime.', icon: ShieldAlert },
    rejected: { tone: 'red', title: 'Verification not approved', text: 'Review the admin note below, update your profile and resubmit it for review.', icon: ShieldAlert },
  }[org.verificationStatus] || { tone: 'amber', title: 'Verification status', text: '', icon: ShieldAlert };
  const Icon = meta.icon;
  return (
    <section className={`card p-6 ${org.verificationStatus === 'rejected' ? 'border-[#F7CCCC]' : org.verificationStatus === 'pending' ? 'border-[#F6E3B4]' : 'border-emerald-100'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${org.verificationStatus === 'approved' ? 'bg-mint text-forest' : org.verificationStatus === 'rejected' ? 'bg-[#FDECEC] text-[#B42E2E]' : 'bg-[#FDF4DF] text-[#8A5A00]'}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">{meta.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{meta.text}</p>
          </div>
        </div>
        <Badge tone={meta.tone}>{org.verificationStatus}</Badge>
      </div>
      {org.verificationNote ? (
        <p className="mt-4 rounded-xl border border-line bg-canvas px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
          <span className="font-semibold text-ink">Admin note: </span>{org.verificationNote}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
        <span>Submitted {formatDate(org.submittedAt || org.createdAt)}</span>
        {org.reviewedAt ? <span>Reviewed {formatDate(org.reviewedAt)}</span> : null}
        <span>Registration no. {org.regNumber}</span>
      </div>
    </section>
  );
}

export default function WelfareProfilePage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/welfare/profile');
  const [formError, setFormError] = useState('');
  const [docs, setDocs] = useState([]);
  const [resending, setResending] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      orgName: '',
      regNumber: '',
      contactPerson: '',
      phone: '',
      area: '',
      address: '',
      capacityPerDay: undefined,
      foodTypes: [],
      description: '',
      website: '',
      vehicleType: '',
    },
  });

  useEffect(() => {
    if (data?.organization) {
      const org = data.organization;
      reset({
        name: data.account?.name || '',
        orgName: org.orgName || '',
        regNumber: org.regNumber || '',
        contactPerson: org.contactPerson || '',
        phone: org.phone || '',
        area: org.area || '',
        address: org.address || '',
        capacityPerDay: org.capacityPerDay,
        foodTypes: org.foodTypes || [],
        description: org.description || '',
        website: org.website || '',
        vehicleType: org.vehicleType || '',
      });
      setDocs((org.documents || []).map((d) => ({ name: d.name || '', url: d.url || '' })));
    }
  }, [data, reset]);

  async function onSubmit(values) {
    setFormError('');
    const cleanDocs = docs.filter((d) => d.name.trim() && d.url.trim());
    try {
      const res = await apiFetch('/api/welfare/profile', { method: 'PATCH', body: { ...values, documents: cleanDocs } });
      toast.success('Organization profile saved', res.message);
      reload({ silent: true });
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (field !== 'documents' && !field.startsWith('documents.')) setError(field, { type: 'server', message });
        });
      }
      setFormError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function resendVerification() {
    if (!data?.account?.email) return;
    setResending(true);
    try {
      const res = await apiFetch('/api/auth/resend-verification', { method: 'POST', body: { email: data.account.email } });
      toast.success('Verification email', res.message);
      if (res.verifyUrl) setDevVerifyUrl(res.verifyUrl);
    } catch (err) {
      toast.error('Could not resend', err.message);
    } finally {
      setResending(false);
    }
  }

  if (loading) return <PageLoader label="Loading organization profile…" />;
  if (error || !data?.organization) {
    return (
      <div className="card p-10 text-center">
        <p className="text-sm text-danger">{error || 'Organization profile not found.'}</p>
        <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
      </div>
    );
  }

  const org = data.organization;
  const resubmitting = org.verificationStatus === 'rejected';

  return (
    <div>
      <PageHeader
        eyebrow="Organization profile"
        title="Organization profile"
        description="Keep your organization details current. Admins review these details for verification, and donors see your organization name after you request food."
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <div className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="card p-6" noValidate>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                <Building2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Organization details</h2>
                <p className="text-xs text-muted">Fields marked with * are required.</p>
              </div>
            </div>

            {formError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            ) : null}

            {resubmitting ? (
              <p className="mt-4 rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] px-3.5 py-3 text-[13px] leading-relaxed text-[#7a5200]">
                Saving this form will resubmit your organization for admin verification. Make sure your details and
                documents are complete.
              </p>
            ) : null}

            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="org-edit-name" className="field-label">Organization name *</label>
                <input id="org-edit-name" {...register('orgName')} className={`field-input ${errors.orgName ? 'field-input-error' : ''}`} />
                {errors.orgName ? <p className="field-error">{errors.orgName.message}</p> : null}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="org-edit-reg" className="field-label">Registration number *</label>
                  <input id="org-edit-reg" {...register('regNumber')} className={`field-input ${errors.regNumber ? 'field-input-error' : ''}`} />
                  {errors.regNumber ? <p className="field-error">{errors.regNumber.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="org-edit-account" className="field-label">Account holder name *</label>
                  <input id="org-edit-account" {...register('name')} className={`field-input ${errors.name ? 'field-input-error' : ''}`} />
                  {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="org-edit-contact" className="field-label">Contact person *</label>
                  <input id="org-edit-contact" {...register('contactPerson')} className={`field-input ${errors.contactPerson ? 'field-input-error' : ''}`} />
                  {errors.contactPerson ? <p className="field-error">{errors.contactPerson.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="org-edit-phone" className="field-label">Phone *</label>
                  <input id="org-edit-phone" inputMode="tel" {...register('phone')} className={`field-input ${errors.phone ? 'field-input-error' : ''}`} />
                  {errors.phone ? <p className="field-error">{errors.phone.message}</p> : null}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="org-edit-area" className="field-label">Area in Karachi *</label>
                  <select id="org-edit-area" {...register('area')} className={`field-input ${errors.area ? 'field-input-error' : ''}`}>
                    <option value="" disabled>Select area</option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  {errors.area ? <p className="field-error">{errors.area.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="org-edit-capacity" className="field-label">Daily capacity (meals) *</label>
                  <input id="org-edit-capacity" type="number" min="1" step="1" {...register('capacityPerDay', { valueAsNumber: true })} className={`field-input num ${errors.capacityPerDay ? 'field-input-error' : ''}`} />
                  {errors.capacityPerDay ? <p className="field-error">{errors.capacityPerDay.message}</p> : null}
                </div>
              </div>

              <div>
                <label htmlFor="org-edit-address" className="field-label">Organization address *</label>
                <input id="org-edit-address" {...register('address')} className={`field-input ${errors.address ? 'field-input-error' : ''}`} />
                {errors.address ? <p className="field-error">{errors.address.message}</p> : null}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="org-edit-vehicle" className="field-label">Usual transport</label>
                  <select id="org-edit-vehicle" {...register('vehicleType')} className="field-input">
                    <option value="">Select transport (optional)</option>
                    {VEHICLE_TYPES.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="org-edit-website" className="field-label">Website (optional)</label>
                  <input id="org-edit-website" type="url" placeholder="https://…" {...register('website')} className={`field-input ${errors.website ? 'field-input-error' : ''}`} />
                  {errors.website ? <p className="field-error">{errors.website.message}</p> : null}
                </div>
              </div>

              <div>
                <label htmlFor="org-edit-description" className="field-label">About your organization *</label>
                <textarea id="org-edit-description" rows={4} {...register('description')} className={`field-input resize-y ${errors.description ? 'field-input-error' : ''}`} />
                {errors.description ? <p className="field-error">{errors.description.message}</p> : null}
              </div>

              <div>
                <p className="field-label">Food types you can handle *</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((category) => (
                    <label key={category.value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px] font-medium text-ink transition has-[:checked]:border-emerald has-[:checked]:bg-mint/60 has-[:checked]:text-forest">
                      <input type="checkbox" value={category.value} {...register('foodTypes')} className="h-4 w-4 shrink-0 accent-emerald" />
                      {category.label}
                    </label>
                  ))}
                </div>
                {errors.foodTypes ? <p className="field-error">{errors.foodTypes.message}</p> : null}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="field-label mb-0">Supporting documents <span className="font-normal text-muted">(optional)</span></p>
                  <Button type="button" variant="outline" size="sm" onClick={() => setDocs((items) => [...items, { name: '', url: '' }])}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add document
                  </Button>
                </div>
                <p className="field-hint mb-3">
                  Add links to your registration certificate, trust deed or introduction letter. Admins see these during
                  verification. Upload the file to a cloud drive and paste a public or shareable link.
                </p>
                {docs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line bg-canvas px-3.5 py-3 text-[13px] text-muted">
                    No documents added yet. You can add links now or bring documents when an admin asks.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {docs.map((doc, index) => (
                      <li key={index} className="flex flex-col gap-2 rounded-xl border border-line bg-canvas p-3 sm:flex-row sm:items-center">
                        <FileText className="hidden h-4 w-4 shrink-0 text-emerald sm:block" aria-hidden="true" />
                        <input
                          aria-label={`Document ${index + 1} name`}
                          placeholder="Document name (e.g. Registration certificate)"
                          value={doc.name}
                          onChange={(e) => setDocs((items) => items.map((d, i) => (i === index ? { ...d, name: e.target.value } : d)))}
                          className="field-input flex-1"
                        />
                        <input
                          aria-label={`Document ${index + 1} link`}
                          placeholder="https://link-to-document"
                          value={doc.url}
                          onChange={(e) => setDocs((items) => items.map((d, i) => (i === index ? { ...d, url: e.target.value } : d)))}
                          className="field-input flex-1 sm:flex-[1.4]"
                        />
                        <button
                          type="button"
                          onClick={() => setDocs((items) => items.filter((_, i) => i !== index))}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-muted transition hover:border-[#F7CCCC] hover:text-danger"
                          aria-label={`Remove document ${index + 1}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty && !resubmitting}>
                {!isSubmitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                {resubmitting ? 'Save and resubmit for verification' : 'Save organization profile'}
              </Button>
              {!isDirty ? <span className="text-xs text-muted">No unsaved changes.</span> : <span className="text-xs font-medium text-[#8A5A00]">You have unsaved changes.</span>}
            </div>
          </form>

          <ChangePasswordCard />
        </div>

        <div className="space-y-6">
          <VerificationCard org={org} />

          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Account &amp; email</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Account email</dt>
                <dd className="mt-0.5 break-all font-medium text-ink">{data.account?.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Email status</dt>
                <dd className="mt-1">
                  {data.account?.emailVerified ? <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified</Badge> : <Badge tone="amber">Not verified</Badge>}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Member since</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatDate(data.account?.memberSince)}</dd>
              </div>
            </dl>
            {!data.account?.emailVerified ? (
              <div className="mt-4 rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] p-4">
                <p className="text-[13px] leading-relaxed text-[#7a5200]">
                  Verify your email to keep your account secure. If email delivery is not configured, a development link
                  is shown here.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={resendVerification} loading={resending}>
                  {!resending ? <MailCheck className="h-4 w-4" aria-hidden="true" /> : null}
                  Send verification email
                </Button>
                {devVerifyUrl ? <a href={devVerifyUrl} className="link mt-3 block break-all text-[13px]">{devVerifyUrl}</a> : null}
              </div>
            ) : null}
          </section>

          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">How verification works</h2>
            <ol className="mt-3 space-y-3 text-[13px] leading-relaxed text-muted">
              <li><strong className="text-ink">1. You submit details.</strong> Organization name, registration number, contact person, area and capacity.</li>
              <li><strong className="text-ink">2. An admin reviews.</strong> The admin checks your documents and approves or rejects the application with a note.</li>
              <li><strong className="text-ink">3. You can request food.</strong> Only approved organizations can request donations and verify pickups.</li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
