'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, BadgeCheck, MailCheck, Save, UserRound } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { donorProfileUpdateSchema } from '@/lib/validation';
import { AREA_NAMES, DONOR_TYPES } from '@/lib/constants';
import { formatDate } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';

export default function DonorProfilePage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/donor/profile');
  const [formError, setFormError] = useState('');
  const [resending, setResending] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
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
    } catch (err) {
      if (err.fields) Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      setFormError(err.message);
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

  if (loading) return <PageLoader label="Loading profile…" />;
  if (error) {
    return (
      <div className="card p-10 text-center">
        <p className="text-sm text-danger">{error}</p>
        <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Profile settings" title="Profile settings" description="Keep your contact details and donor profile up to date." />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Donor profile</h2>
                <p className="text-xs text-muted">Members since {formatDate(data.account?.memberSince)}</p>
              </div>
            </div>

            {formError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pf-name" className="field-label">Full name</label>
                  <input id="pf-name" {...register('name')} className={`field-input ${errors.name ? 'field-input-error' : ''}`} />
                  {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="pf-type" className="field-label">Donor type</label>
                  <select id="pf-type" {...register('donorType')} className={`field-input ${errors.donorType ? 'field-input-error' : ''}`}>
                    {DONOR_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                  {errors.donorType ? <p className="field-error">{errors.donorType.message}</p> : null}
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pf-phone" className="field-label">Mobile number</label>
                  <input id="pf-phone" inputMode="tel" {...register('phone')} className={`field-input ${errors.phone ? 'field-input-error' : ''}`} />
                  {errors.phone ? <p className="field-error">{errors.phone.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="pf-area" className="field-label">Area in Karachi</label>
                  <select id="pf-area" {...register('area')} className={`field-input ${errors.area ? 'field-input-error' : ''}`}>
                    <option value="" disabled>Select area</option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  {errors.area ? <p className="field-error">{errors.area.message}</p> : null}
                </div>
              </div>
              <div>
                <label htmlFor="pf-address" className="field-label">Kitchen / business address <span className="font-normal text-muted">(optional)</span></label>
                <input id="pf-address" {...register('address')} className={`field-input ${errors.address ? 'field-input-error' : ''}`} />
                {errors.address ? <p className="field-error">{errors.address.message}</p> : null}
              </div>
              <div>
                <label htmlFor="pf-bio" className="field-label">Short bio <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="pf-bio" rows={3} {...register('bio')} className={`field-input resize-y ${errors.bio ? 'field-input-error' : ''}`} placeholder="Tell organizations a little about your kitchen or food business." />
                {errors.bio ? <p className="field-error">{errors.bio.message}</p> : null}
              </div>
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {!isSubmitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save profile
              </Button>
            </form>
          </section>

          <ChangePasswordCard />
        </div>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Account &amp; email</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Email address</dt>
                <dd className="mt-0.5 break-all font-medium text-ink">{data.account?.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Email status</dt>
                <dd className="mt-1">
                  {data.account?.emailVerified ? (
                    <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified</Badge>
                  ) : (
                    <Badge tone="amber">Not verified</Badge>
                  )}
                </dd>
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
                {devVerifyUrl ? (
                  <a href={devVerifyUrl} className="link mt-3 block break-all text-[13px]">{devVerifyUrl}</a>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Privacy reminder</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-muted">
              <li>• Public listings show only the pickup area, never your exact address.</li>
              <li>• Your full pickup address is shared only with the organization whose request you accept.</li>
              <li>• Your phone number is shared with the organization when you accept its request.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
