'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  faBuilding,
  faCheck,
  faCircleCheck,
  faEnvelope,
  faFileLines,
  faFloppyDisk,
  faGlobe,
  faLocationDot,
  faPhone,
  faPlus,
  faShieldHalved,
  faTrashCan,
  faTriangleExclamation,
  faTruckFast,
  faUser,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { welfareProfileUpdateSchema } from '@/lib/validation';
import { AREA_NAMES, CATEGORIES, CATEGORY_VALUES, VEHICLE_TYPES } from '@/lib/constants';
import { formatDate, initials } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert, ProgressSteps, SectionCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/primitives';
import { Skeleton } from '@/components/ui/Skeleton';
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
    approved: { tone: 'green', title: 'Organization verified', text: 'Your organization can browse and request donations. The verification badge is shown to donors.', icon: faCircleCheck },
    pending: { tone: 'amber', title: 'Waiting for admin review', text: 'An admin is reviewing your application. You can prepare your profile in the meantime.', icon: faShieldHalved },
    rejected: { tone: 'red', title: 'Verification not approved', text: 'Review the admin note below, update your profile and resubmit it for review.', icon: faTriangleExclamation },
  }[org.verificationStatus] || { tone: 'amber', title: 'Verification status', text: '', icon: faShieldHalved };

  const steps = [
    { label: 'Details submitted', state: 'done', at: formatDate(org.submittedAt || org.createdAt) },
    {
      label: 'Admin review',
      state: org.verificationStatus === 'pending' ? 'current' : 'done',
      at: org.reviewedAt ? formatDate(org.reviewedAt) : null,
    },
    {
      label: org.verificationStatus === 'rejected' ? 'Not approved' : 'Approved to request',
      state: org.verificationStatus === 'approved' ? 'done' : org.verificationStatus === 'rejected' ? 'bad' : 'todo',
    },
  ];

  return (
    <section
      className={cn(
        'card p-5 sm:p-6',
        org.verificationStatus === 'rejected' && 'border-[#EFC4BE]',
        org.verificationStatus === 'pending' && 'border-[#A9DCC2]',
        org.verificationStatus === 'approved' && 'border-emerald-100'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
              org.verificationStatus === 'approved' && 'bg-mint text-softemerald',
              org.verificationStatus === 'rejected' && 'bg-[#FBEAE7] text-[#B23A2E]',
              org.verificationStatus !== 'approved' && org.verificationStatus !== 'rejected' && 'bg-[#FBF3E2] text-[#96690F]'
            )}
          >
            <Icon icon={meta.icon} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight text-ink">{meta.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{meta.text}</p>
          </div>
        </div>
        <Badge tone={meta.tone} className="shrink-0 capitalize">
          {org.verificationStatus}
        </Badge>
      </div>

      <ProgressSteps steps={steps} className="mt-5" />

      {org.verificationNote ? (
        <p className="mt-4 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-ink/80">
          <span className="font-semibold text-ink">Admin note: </span>
          {org.verificationNote}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
        <span>Submitted {formatDate(org.submittedAt || org.createdAt)}</span>
        {org.reviewedAt ? <span>Reviewed {formatDate(org.reviewedAt)}</span> : null}
        <span>
          Registration no. <span className="font-semibold text-ink">{org.regNumber}</span>
        </span>
      </div>
    </section>
  );
}

export default function WelfareProfilePage() {
  const toast = useToast();
  const router = useRouter();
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
    watch,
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
      router.refresh();
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (field !== 'documents' && !field.startsWith('documents.')) setError(field, { type: 'server', message });
        });
      }
      setFormError(err.message);
      toast.error('Could not save organization profile', err.message);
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

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Organization profile" title="Edit Profile" description="Keep your organization details current." />
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="card space-y-4 p-6">
            <Skeleton className="h-14 w-2/3" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
          <div className="card h-72 p-6">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.organization) {
    return (
      <div>
        <PageHeader eyebrow="Organization profile" title="Edit Profile" />
        <ErrorCard message={error || 'Organization profile not found.'} onRetry={() => reload()} />
      </div>
    );
  }

  const org = data.organization;
  const resubmitting = org.verificationStatus === 'rejected';
  const displayOrgName = watch('orgName') || org.orgName;
  const selectedFoodTypes = watch('foodTypes') || [];

  return (
    <div>
      <PageHeader
        eyebrow="Organization profile"
        title="Edit Profile"
        description="Keep your organization details current. Admins review these details for verification, and donors see your organization name after you request food."
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <Stagger className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative bg-gradient-to-br from-forest-900 via-forest to-emerald px-6 py-6 text-white">
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-wrap items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white/15 font-display text-xl font-extrabold ring-1 ring-white/30 backdrop-blur">
                  {initials(displayOrgName) || 'W'}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-xl font-extrabold text-white">{displayOrgName}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/80">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon={faLocationDot} className="h-3.5 w-3.5" /> {watch('area') || org.area}, Karachi
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon={faUsers} className="h-3.5 w-3.5" /> {watch('capacityPerDay') || org.capacityPerDay} meals/day
                    </span>
                    <span>Reg. {org.regNumber}</span>
                  </p>
                </div>
                <span className="ml-auto">
                  {org.verificationStatus === 'approved' ? (
                    <Badge tone="mint">
                      <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  ) : (
                    <Badge tone={org.verificationStatus === 'rejected' ? 'red' : 'amber'} className="capitalize">
                      {org.verificationStatus}
                    </Badge>
                  )}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-6" noValidate>
              <div className="flex items-center gap-3">
                <span className="icon-tile !h-10 !w-10 !rounded-xl">
                  <Icon icon={faBuilding} className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold leading-tight text-ink">Organization details</h3>
                  <p className="mt-0.5 text-xs text-muted">Fields marked with * are required.</p>
                </div>
              </div>

              <FormAlert message={formError} className="mt-4" />

              {resubmitting ? (
                <p className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] px-4 py-3 text-[13px] leading-relaxed text-[#96690F]">
                  <Icon icon={faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                  Saving this form will resubmit your organization for admin verification. Make sure your details and
                  documents are complete.
                </p>
              ) : null}

              <div className="mt-5 space-y-5">
                <Input id="org-edit-name" label="Organization name *" icon={faBuilding} error={errors.orgName?.message} {...register('orgName')} />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Input id="org-edit-reg" label="Registration number *" error={errors.regNumber?.message} {...register('regNumber')} />
                  <Input id="org-edit-account" label="Account holder name *" icon={faUser} error={errors.name?.message} {...register('name')} />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Input id="org-edit-contact" label="Contact person *" icon={faUser} error={errors.contactPerson?.message} {...register('contactPerson')} />
                  <Input id="org-edit-phone" label="Phone *" icon={faPhone} inputMode="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Select id="org-edit-area" label="Area in Karachi *" error={errors.area?.message} {...register('area')}>
                    <option value="" disabled>
                      Select area
                    </option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    id="org-edit-capacity"
                    label="Daily capacity (meals) *"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    className="num"
                    error={errors.capacityPerDay?.message}
                    {...register('capacityPerDay', { valueAsNumber: true })}
                  />
                </div>

                <Input id="org-edit-address" label="Organization address *" icon={faLocationDot} autoComplete="street-address" error={errors.address?.message} {...register('address')} />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Select id="org-edit-vehicle" label="Usual transport" {...register('vehicleType')}>
                    <option value="">Select transport (optional)</option>
                    {VEHICLE_TYPES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </Select>
                  <Input id="org-edit-website" label="Website (optional)" icon={faGlobe} type="url" placeholder="https://…" error={errors.website?.message} {...register('website')} />
                </div>

                <Textarea id="org-edit-description" label="About your organization *" rows={4} className="resize-y" error={errors.description?.message} {...register('description')} />

                <div>
                  <p className="field-label">
                    Food types you can handle *{' '}
                    <span className="num font-normal text-muted">({selectedFoodTypes.length} selected)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {CATEGORIES.map((category) => {
                      const active = selectedFoodTypes.includes(category.value);
                      return (
                        <label
                          key={category.value}
                          className={cn(
                            'flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2.5 text-[13px] font-medium transition active:scale-[0.98]',
                            active
                              ? 'border-emerald bg-mint/70 text-softemerald shadow-soft ring-2 ring-emerald/15'
                              : 'border-line bg-canvas text-ink hover:border-emerald/40'
                          )}
                        >
                          <input type="checkbox" value={category.value} {...register('foodTypes')} className="peer sr-only" />
                          <span
                            className={cn(
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition',
                              active ? 'border-emerald bg-emerald text-white' : 'border-line bg-graphite text-transparent'
                            )}
                            aria-hidden="true"
                          >
                            <Icon icon={faCheck} className="h-3 w-3" />
                          </span>
                          {category.label}
                        </label>
                      );
                    })}
                  </div>
                  {errors.foodTypes ? <p className="field-error">{errors.foodTypes.message}</p> : null}
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="field-label mb-0">
                      Supporting documents <span className="font-normal text-muted">(optional)</span>
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10"
                      onClick={() => setDocs((items) => [...items, { name: '', url: '' }])}
                    >
                      <Icon icon={faPlus} className="h-3.5 w-3.5" /> Add document
                    </Button>
                  </div>
                  <p className="field-hint mb-3">
                    Add links to your registration certificate, trust deed or introduction letter. Admins see these during
                    verification. Upload the file to a cloud drive and paste a public or shareable link.
                  </p>
                  {docs.length === 0 ? (
                    <p className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line bg-canvas px-4 py-3.5 text-[13px] leading-relaxed text-muted">
                      <Icon icon={faFileLines} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                      No documents added yet. You can add links now or bring documents when an admin asks.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {docs.map((doc, index) => (
                        <li key={index} className="flex flex-col gap-2 rounded-2xl border border-line bg-canvas p-3 sm:flex-row sm:items-center">
                          <Icon icon={faFileLines} className="hidden h-4 w-4 shrink-0 text-emerald sm:block" />
                          <input
                            aria-label={`Document ${index + 1} name`}
                            placeholder="Document name (e.g. Registration certificate)"
                            value={doc.name}
                            onChange={(e) => setDocs((items) => items.map((d, i) => (i === index ? { ...d, name: e.target.value } : d)))}
                            className="field-input min-h-11 flex-1"
                          />
                          <input
                            aria-label={`Document ${index + 1} link`}
                            placeholder="https://link-to-document"
                            value={doc.url}
                            onChange={(e) => setDocs((items) => items.map((d, i) => (i === index ? { ...d, url: e.target.value } : d)))}
                            className="field-input min-h-11 flex-1 sm:flex-[1.4]"
                          />
                          <button
                            type="button"
                            onClick={() => setDocs((items) => items.filter((_, i) => i !== index))}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-graphite text-muted transition hover:border-[#EFC4BE] hover:text-danger active:scale-95"
                            aria-label={`Remove document ${index + 1}`}
                          >
                            <Icon icon={faTrashCan} className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                <Button type="submit" loading={isSubmitting} disabled={!isDirty && !resubmitting} className="min-h-11">
                  {!isSubmitting ? <Icon icon={faFloppyDisk} className="h-4 w-4" /> : null}
                  {isSubmitting ? 'Saving…' : resubmitting ? 'Save and resubmit for verification' : 'Save organization profile'}
                </Button>
                <span className={isDirty ? 'text-xs font-semibold text-[#96690F]' : 'text-xs text-muted'}>
                  {isDirty ? 'You have unsaved changes.' : 'No unsaved changes.'}
                </span>
              </div>
            </form>
          </section>

          <ChangePasswordCard />
        </Stagger>

        <Stagger className="space-y-6">
          <VerificationCard org={org} />

          <SectionCard icon={faEnvelope} title="Account & email" description="Your sign-in email and verification status">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Account email</dt>
                <dd className="mt-1 break-all font-semibold text-ink">{data.account?.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Email status</dt>
                <dd className="mt-1.5">
                  {data.account?.emailVerified ? (
                    <Badge tone="green">
                      <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  ) : (
                    <Badge tone="amber">
                      <Icon icon={faTriangleExclamation} className="h-3.5 w-3.5" /> Not verified
                    </Badge>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Member since</dt>
                <dd className="mt-1 font-semibold text-ink">{formatDate(data.account?.memberSince)}</dd>
              </div>
            </dl>
            {!data.account?.emailVerified ? (
              <div className="mt-4 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-4">
                <p className="text-[13px] leading-relaxed text-[#96690F]">
                  Verify your email to keep your account secure. If email delivery is not configured, a development link
                  is shown here.
                </p>
                <Button variant="outline" size="sm" className="mt-3 min-h-10" onClick={resendVerification} loading={resending}>
                  {!resending ? <Icon icon={faEnvelope} className="h-4 w-4" /> : null}
                  {resending ? 'Sending…' : 'Send verification email'}
                </Button>
                {devVerifyUrl ? (
                  <a href={devVerifyUrl} className="link mt-3 block break-all text-[13px]">
                    {devVerifyUrl}
                  </a>
                ) : null}
              </div>
            ) : null}
          </SectionCard>

          <SectionCard icon={faShieldHalved} title="How verification works" description="Three steps to requesting food">
            <ol className="space-y-4">
              {[
                { title: 'You submit details', text: 'Organization name, registration number, contact person, area and capacity.' },
                { title: 'An admin reviews', text: 'The admin checks your documents and approves or rejects the application with a note.' },
                { title: 'You can request food', text: 'Only approved organizations can request donations and verify pickups.' },
              ].map((step, index) => (
                <li key={step.title} className="relative flex gap-3.5">
                  {index < 2 ? <span className="absolute left-[13px] top-8 h-[calc(100%-20px)] w-px bg-line" aria-hidden="true" /> : null}
                  <span className="num relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-extrabold text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0 pb-1">
                    <p className="text-sm font-bold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-canvas px-3.5 py-3 text-[12px] leading-relaxed text-muted">
              <Icon icon={faTruckFast} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
              Keep your transport and capacity current so donors can judge whether a pickup is realistic.
            </p>
          </SectionCard>
        </Stagger>
      </div>
    </div>
  );
}
