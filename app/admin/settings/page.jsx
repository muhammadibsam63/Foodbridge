'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Mail, Megaphone, Phone, Save, Settings, Clock } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { settingsSchema } from '@/lib/validation';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';

export default function AdminSettingsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/settings');
  const [formError, setFormError] = useState('');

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
      reload({ silent: true });
    } catch (err) {
      setFormError(err.message);
    }
  }

  if (loading) return <PageLoader label="Loading settings…" />;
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
      <PageHeader
        eyebrow="System settings"
        title="System settings"
        description="Public contact details shown on the Contact page and footer, plus the announcement banner shown at the top of every dashboard."
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <div className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="card p-6" noValidate>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Platform contact details</h2>
                <p className="text-xs text-muted">Shown publicly on the Contact page and footer.</p>
              </div>
            </div>

            {formError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            ) : null}

            <div className="mt-5 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="set-email" className="field-label">Contact email *</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                    <input id="set-email" type="email" {...register('contactEmail')} className={`field-input pl-9 ${errors.contactEmail ? 'field-input-error' : ''}`} />
                  </div>
                  {errors.contactEmail ? <p className="field-error">{errors.contactEmail.message}</p> : null}
                </div>
                <div>
                  <label htmlFor="set-phone" className="field-label">Contact phone *</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                    <input id="set-phone" {...register('contactPhone')} className={`field-input pl-9 ${errors.contactPhone ? 'field-input-error' : ''}`} />
                  </div>
                  {errors.contactPhone ? <p className="field-error">{errors.contactPhone.message}</p> : null}
                </div>
              </div>

              <div>
                <label htmlFor="set-hours" className="field-label">Support hours *</label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input id="set-hours" {...register('supportHours')} className={`field-input pl-9 ${errors.supportHours ? 'field-input-error' : ''}`} />
                </div>
                {errors.supportHours ? <p className="field-error">{errors.supportHours.message}</p> : null}
              </div>

              <div>
                <label htmlFor="set-address" className="field-label">Office address *</label>
                <input id="set-address" {...register('officeAddress')} className={`field-input ${errors.officeAddress ? 'field-input-error' : ''}`} />
                {errors.officeAddress ? <p className="field-error">{errors.officeAddress.message}</p> : null}
              </div>

              <div className="border-t border-line pt-5">
                <label htmlFor="set-announcement" className="field-label">
                  <span className="inline-flex items-center gap-1.5"><Megaphone className="h-4 w-4 text-emerald" aria-hidden="true" /> Dashboard announcement <span className="font-normal text-muted">(optional)</span></span>
                </label>
                <textarea
                  id="set-announcement"
                  rows={3}
                  maxLength={240}
                  {...register('announcement')}
                  className={`field-input resize-none ${errors.announcement ? 'field-input-error' : ''}`}
                  placeholder="e.g. Eid food drive this weekend: donors, please list surplus food before Friday 6 PM."
                />
                <div className="mt-1 flex items-center justify-between gap-2">
                  {errors.announcement ? <p className="field-error">{errors.announcement.message}</p> : <p className="field-hint">Shown as a dismissible banner at the top of every donor, welfare and admin dashboard. Leave empty to hide it.</p>}
                  <span className="num shrink-0 text-[11px] text-muted">{announcementText.length}/240</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {!isSubmitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
                Save settings
              </Button>
              {isDirty ? <span className="text-xs font-medium text-[#8A5A00]">You have unsaved changes.</span> : <span className="text-xs text-muted">All changes are saved.</span>}
            </div>
          </form>

          <ChangePasswordCard />
        </div>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Announcement preview</h2>
            <p className="mt-1 text-xs text-muted">This is how the banner appears on dashboards.</p>
            <div className="mt-4 rounded-2xl border border-line bg-canvas p-4">
              {announcementText.trim() ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-mint/70 px-4 py-3 text-sm leading-relaxed text-forest">
                  <Megaphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="flex-1">{announcementText}</p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-line bg-white px-4 py-5 text-center text-[13px] text-muted">No announcement. The dashboard banner is hidden.</p>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Dashboards refresh banners every 45 seconds. Users can dismiss the banner for their session.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Where settings appear</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-muted">
              <li><strong className="text-ink">Contact email, phone, hours and address</strong> appear on the public Contact page and in the footer.</li>
              <li><strong className="text-ink">Contact form messages</strong> are stored in the database and shown on the Activity Logs page.</li>
              <li><strong className="text-ink">The announcement</strong> appears in all three dashboards until dismissed.</li>
              <li><strong className="text-ink">Every settings change</strong> is recorded in the activity log with your name.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
