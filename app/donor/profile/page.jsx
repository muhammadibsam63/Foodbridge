'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faCircleCheck,
  faEnvelope,
  faFloppyDisk,
  faLocationDot,
  faLock,
  faPhone,
  faShieldHalved,
  faStore,
  faTriangleExclamation,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { donorProfileUpdateSchema } from '@/lib/validation';
import { AREA_NAMES, DONOR_TYPES } from '@/lib/constants';
import { formatDate, initials } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert, SectionCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/primitives';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';

export default function DonorProfilePage() {
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useFetch('/api/donor/profile');
  const [formError, setFormError] = useState('');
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
    resolver: zodResolver(donorProfileUpdateSchema),
    defaultValues: { name: '', donorType: 'Household', phone: '', area: '', address: '', bio: '' },
  });

  useEffect(() => {
    if (data?.profile) {
      reset({
        name: data.account?.name || '',
        donorType: data.profile.donorType || 'Household',
        phone: data.profile.phone || '',
        area: data.profile.area || '',
        address: data.profile.address || '',
        bio: data.profile.bio || '',
      });
    }
  }, [data, reset]);

  async function onSubmit(values) {
    setFormError('');
    try {
      const res = await apiFetch('/api/donor/profile', { method: 'PATCH', body: values });
      toast.success('Profile saved', res.message);
      reload({ silent: true });
      router.refresh();
    } catch (err) {
      if (err.fields) Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      setFormError(err.message);
      toast.error('Could not save profile', err.message);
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
        <PageHeader eyebrow="Profile settings" title="Edit Profile" description="Keep your contact details and donor profile up to date." />
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="card space-y-4 p-6">
            <Skeleton className="h-14 w-2/3" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="card h-64 p-6">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.profile) {
    return (
      <div>
        <PageHeader eyebrow="Profile settings" title="Edit Profile" />
        <ErrorCard message={error || 'Donor profile not found.'} onRetry={() => reload()} />
      </div>
    );
  }

  const displayName = watch('name') || data.account?.name || 'Donor';

  return (
    <div>
      <PageHeader eyebrow="Profile settings" title="Edit Profile" description="Keep your contact details and donor profile up to date. This is also where you manage your password and email verification." />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
        <Stagger className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative bg-gradient-to-br from-forest-900 via-forest to-emerald px-6 py-6 text-white">
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-wrap items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white/15 font-display text-xl font-extrabold ring-1 ring-white/30 backdrop-blur">
                  {initials(displayName) || 'D'}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-xl font-extrabold text-white">{displayName}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/80">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon={faStore} className="h-3.5 w-3.5" /> {watch('donorType') || data.profile.donorType}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon={faLocationDot} className="h-3.5 w-3.5" /> {watch('area') || data.profile.area}, Karachi
                    </span>
                    <span>Member since {formatDate(data.account?.memberSince)}</span>
                  </p>
                </div>
                <span className="ml-auto">
                  {data.account?.emailVerified ? (
                    <Badge tone="mint">
                      <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Email verified
                    </Badge>
                  ) : (
                    <Badge tone="amber">Email not verified</Badge>
                  )}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-6" noValidate>
              <FormAlert message={formError} className="mb-5" />
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input id="pf-name" label="Full name" icon={faUser} error={errors.name?.message} {...register('name')} />
                  <Select id="pf-type" label="Donor type" error={errors.donorType?.message} {...register('donorType')}>
                    {DONOR_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input id="pf-phone" label="Mobile number" icon={faPhone} inputMode="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
                  <Select id="pf-area" label="Area in Karachi" error={errors.area?.message} {...register('area')}>
                    <option value="" disabled>
                      Select area
                    </option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </div>
                <Input
                  id="pf-address"
                  label="Kitchen / business address (optional)"
                  icon={faLocationDot}
                  autoComplete="street-address"
                  error={errors.address?.message}
                  hint="Private. Only shared with an organization whose request you accept."
                  {...register('address')}
                />
                <Textarea
                  id="pf-bio"
                  label="Short bio (optional)"
                  rows={3}
                  className="resize-y"
                  placeholder="Tell organizations a little about your kitchen or food business."
                  error={errors.bio?.message}
                  {...register('bio')}
                />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                <Button type="submit" loading={isSubmitting} disabled={!isDirty} className="min-h-11">
                  {!isSubmitting ? <Icon icon={faFloppyDisk} className="h-4 w-4" /> : null}
                  {isSubmitting ? 'Saving…' : 'Save profile'}
                </Button>
                <span className={isDirty ? 'text-xs font-semibold text-[#D9B878]' : 'text-xs text-muted'}>
                  {isDirty ? 'You have unsaved changes.' : 'No unsaved changes.'}
                </span>
              </div>
            </form>
          </section>

          <ChangePasswordCard />
        </Stagger>

        <Stagger className="space-y-6">
          <SectionCard icon={faEnvelope} title="Account & email" description="Your sign-in email and verification status">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Email address</dt>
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
            </dl>
            {!data.account?.emailVerified ? (
              <div className="mt-4 rounded-2xl border border-[#5A4A2A] bg-[#2E2A1E] p-4">
                <p className="text-[13px] leading-relaxed text-[#D9B878]">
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

          <SectionCard icon={faShieldHalved} title="Privacy reminder" description="What organizations can and cannot see">
            <ul className="space-y-3 text-[13px] leading-relaxed text-muted">
              {[
                'Public listings show only the pickup area, never your exact address.',
                'Your full pickup address is shared only with the organization whose request you accept.',
                'Your phone number is shared with the organization when you accept its request.',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint text-softemerald">
                    <Icon icon={faLock} className="h-3 w-3" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </SectionCard>
        </Stagger>
      </div>
    </div>
  );
}
