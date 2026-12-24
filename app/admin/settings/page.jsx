'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faBullhorn,
  faCircleCheck,
  faClock,
  faEnvelope,
  faFloppyDisk,
  faGear,
  faLocationDot,
  faPhone,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { settingsSchema } from '@/lib/validation';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';
import { HealthPanel, PlatformConfigPanel } from '@/components/dashboard/AdminOpsPanels';
import { ErrorCard } from '../_shared';

export default function AdminSettingsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/settings');
  const [formError, setFormError] = useState('');
  const [savedAt, setSavedAt] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: { contactEmail: '', contactPhone: '', supportHours: '', officeAddress: '', announcement: '' },
  });

  useEffect(() => {
    if (data?.settings) reset(data.settings);
  }, [data, reset]);

  const announcementText = watch('announcement') || '';

  async function onSubmit(values) {
    setFormError('');
    try {
      const res = await apiFetch('/api/admin/settings', { method: 'PATCH', body: values });
      toast.success('Settings saved', res.message);
      reset(res.settings);
      setSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      reload({ silent: true });
    } catch (err) {
      setFormError(err.message);
      toast.error('Could not save settings', err.message);
    }
  }

  if (loading) return <PageLoader label="Loading settings…" />;
  if (error) {
    return (
      <div>
        <PageHeader eyebrow="System settings" title="System settings" />
        <ErrorCard message={error} onRetry={() => reload()} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="System settings"
        title="System settings"
        description="Public contact details shown on the Contact page and footer, plus the announcement banner shown at the top of every dashboard."
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <div className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="card p-5 sm:p-6" noValidate>
            <div className="flex items-center gap-3">
              <span className="icon-tile"><Icon icon={faGear} className="h-[18px] w-[18px]" /></span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Platform contact details</h2>
                <p className="text-xs text-muted">Shown publicly on the Contact page and footer.</p>
              </div>
            </div>

            {formError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#5A3A34] bg-[#3A2622] px-3.5 py-3 text-sm text-[#D89A91]" role="alert">
                <Icon icon={faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{formError}</p>
              </div>
            ) : null}

            <div className="mt-5 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="set-email" className="field-label">Contact email *</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
                      <Icon icon={faEnvelope} className="h-4 w-4" />
                    </span>
                    <input id="set-email" type="email" {...register('contactEmail')} className={`field-input pl-10 ${errors.contactEmail ? 'field-input-error' : ''}`} />
                  </div>
                  {errors.contactEmail ? <p className="field-error">{errors.contactEmail.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="set-phone" className="field-label">Contact phone *</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
                      <Icon icon={faPhone} className="h-4 w-4" />
                    </span>
                    <input id="set-phone" {...register('contactPhone')} className={`field-input pl-10 ${errors.contactPhone ? 'field-input-error' : ''}`} />
                  </div>
                  {errors.contactPhone ? <p className="field-error">{errors.contactPhone.message}</p> : null}
                </div>
              </div>

              <div>
                <label htmlFor="set-hours" className="field-label">Support hours *</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
                    <Icon icon={faClock} className="h-4 w-4" />
                  </span>
                  <input id="set-hours" {...register('supportHours')} className={`field-input pl-10 ${errors.supportHours ? 'field-input-error' : ''}`} />
                </div>
                {errors.supportHours ? <p className="field-error">{errors.supportHours.message}</p> : null}
              </div>

              <div>
                <label htmlFor="set-address" className="field-label">Office address *</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
                    <Icon icon={faLocationDot} className="h-4 w-4" />
                  </span>
                  <input id="set-address" {...register('officeAddress')} className={`field-input pl-10 ${errors.officeAddress ? 'field-input-error' : ''}`} />
                </div>
                {errors.officeAddress ? <p className="field-error">{errors.officeAddress.message}</p> : null}
              </div>

              <div className="border-t border-line pt-5">
                <label htmlFor="set-announcement" className="field-label">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon icon={faBullhorn} className="h-4 w-4 text-emerald" />
                    Dashboard announcement <span className="font-normal text-muted">(optional)</span>
                  </span>
                </label>
                <textarea
                  id="set-announcement"
                  rows={3}
                  maxLength={240}
                  {...register('announcement')}
                  className={`field-input resize-none ${errors.announcement ? 'field-input-error' : ''}`}
                  placeholder="e.g. Eid food drive this weekend: donors, please list surplus food before Friday 6 PM."
                />
                <div className="mt-1 flex items-start justify-between gap-2">
                  {errors.announcement ? (
                    <p className="field-error">{errors.announcement.message}</p>
                  ) : (
                    <p className="field-hint">Shown as a dismissible banner at the top of every donor, welfare and admin dashboard. Leave empty to hide it.</p>
                  )}
                  <span className="num shrink-0 text-[11px] text-muted">{announcementText.length}/240</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {!isSubmitting ? <Icon icon={faFloppyDisk} className="h-4 w-4" /> : null}
                {isSubmitting ? 'Saving…' : 'Save settings'}
              </Button>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B878]">
                  <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />
                  You have unsaved changes.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Icon icon={faCircleCheck} className="h-3.5 w-3.5 text-fresh" />
                  {savedAt ? `Saved at ${savedAt}. All changes are saved.` : 'All changes are saved.'}
                </span>
              )}
            </div>
          </form>

          <ChangePasswordCard />
        </div>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Announcement preview</h2>
            <p className="mt-1 text-xs text-muted">This is how the banner appears on dashboards.</p>
            <div className="mt-4 rounded-2xl border border-line bg-canvas p-4">
              {announcementText.trim() ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-mint/70 px-4 py-3 text-sm leading-relaxed text-softemerald">
                  <Icon icon={faBullhorn} className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="min-w-0 flex-1">{announcementText}</p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-line bg-graphite px-4 py-5 text-center text-[13px] text-muted">No announcement. The dashboard banner is hidden.</p>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Dashboards refresh banners every 45 seconds. Users can dismiss the banner for their session.
            </p>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Where settings appear</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-muted">
              <li className="flex items-start gap-2.5"><Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-fresh" /><span><strong className="text-ink">Contact email, phone, hours and address</strong> appear on the public Contact page and in the footer.</span></li>
              <li className="flex items-start gap-2.5"><Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-fresh" /><span><strong className="text-ink">Contact form messages</strong> are stored in the database and shown on the Activity Logs page.</span></li>
              <li className="flex items-start gap-2.5"><Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-fresh" /><span><strong className="text-ink">The announcement</strong> appears in all three dashboards until dismissed.</span></li>
              <li className="flex items-start gap-2.5"><Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-fresh" /><span><strong className="text-ink">Every settings change</strong> is recorded in the activity log with your name.</span></li>
            </ul>
          </section>
        </div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2 xl:items-start">
        <PlatformConfigPanel />
        <HealthPanel />
      </div>
    </div>
  );
}
