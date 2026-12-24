'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faCircleCheck,
  faEnvelope,
  faFloppyDisk,
  faShieldHalved,
  faTriangleExclamation,
  faUser,
  faUserPen,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { adminProfileUpdateSchema } from '@/lib/validation';
import { formatDate, initials } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert, SectionCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input } from '@/components/ui/primitives';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';

export default function AdminProfilePage() {
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useFetch('/api/admin/profile');
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(adminProfileUpdateSchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (data?.account) reset({ name: data.account.name || '' });
  }, [data, reset]);

  async function onSubmit(values) {
    setFormError('');
    try {
      const res = await apiFetch('/api/admin/profile', { method: 'PATCH', body: values });
      toast.success('Profile saved', res.message);
      reload({ silent: true });
      router.refresh();
    } catch (err) {
      if (err.fields) Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      setFormError(err.message);
      toast.error('Could not save profile', err.message);
    }
  }

  if (loading && !data) {
    return (
      <div>
        <PageHeader eyebrow="Account" title="Edit Profile" description="Update your admin profile." />
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div>
        <PageHeader eyebrow="Account" title="Edit Profile" />
        <ErrorCard message={error} onRetry={() => reload()} />
      </div>
    );
  }

  const displayName = watch('name') || data?.account?.name || 'Admin';

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Edit Profile"
        description="Update the name shown across the admin dashboard. Your sign-in email and role stay unchanged."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Stagger className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex items-center gap-4 border-b border-line bg-gradient-to-r from-soft/80 to-graphite px-5 py-5 sm:px-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-mint font-display text-lg font-extrabold text-softemerald">
                {initials(displayName)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-extrabold text-ink">{displayName}</p>
                <p className="truncate text-sm text-muted">{data?.account?.email}</p>
                <Badge tone="green" className="mt-1.5">
                  <Icon icon={faShieldHalved} className="h-3 w-3" /> Admin
                </Badge>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-6" noValidate>
              {formError ? <FormAlert message={formError} /> : null}
              <Input
                id="admin-name"
                label="Full name"
                icon={faUser}
                autoComplete="name"
                placeholder="Your name"
                error={errors.name?.message}
                hint="Shown in the sidebar, top bar and activity records."
                {...register('name')}
              />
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
                <dd className="mt-1 break-all font-semibold text-ink">{data?.account?.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Email status</dt>
                <dd className="mt-1.5">
                  {data?.account?.emailVerified ? (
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
              {data?.account?.memberSince ? (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Member since</dt>
                  <dd className="mt-1 font-semibold text-ink">{formatDate(data.account.memberSince)}</dd>
                </div>
              ) : null}
            </dl>
          </SectionCard>

          <SectionCard icon={faUserPen} title="Profile tips" description="Keep your admin identity clear">
            <p className="text-[13px] leading-relaxed text-muted">
              Use the name your team recognizes. It appears in the profile menu, sidebar and activity logs so
              verification and moderation actions are easy to trace.
            </p>
          </SectionCard>
        </Stagger>
      </div>
    </div>
  );
}
