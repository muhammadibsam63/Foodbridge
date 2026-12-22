'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, KeyRound } from 'lucide-react';
import { passwordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });

export default function ChangePasswordCard() {
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword: values.currentPassword, newPassword: values.newPassword },
      });
      toast.success('Password updated', data.message);
      reset();
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (['currentPassword', 'newPassword'].includes(field)) setError(field, { type: 'server', message });
        });
      }
      setFormError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card p-6" noValidate>
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
          <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold text-ink">Change password</h2>
          <p className="text-xs text-muted">Changing your password signs out older sessions on other devices.</p>
        </div>
      </div>

      {formError ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="cp-current" className="field-label">Current password</label>
          <input id="cp-current" type="password" autoComplete="current-password" {...register('currentPassword')} className={`field-input ${errors.currentPassword ? 'field-input-error' : ''}`} />
          {errors.currentPassword ? <p className="field-error">{errors.currentPassword.message}</p> : null}
        </div>
        <div>
          <label htmlFor="cp-new" className="field-label">New password</label>
          <input id="cp-new" type="password" autoComplete="new-password" {...register('newPassword')} className={`field-input ${errors.newPassword ? 'field-input-error' : ''}`} />
          {errors.newPassword ? <p className="field-error">{errors.newPassword.message}</p> : null}
        </div>
        <div>
          <label htmlFor="cp-confirm" className="field-label">Confirm new password</label>
          <input id="cp-confirm" type="password" autoComplete="new-password" {...register('confirmPassword')} className={`field-input ${errors.confirmPassword ? 'field-input-error' : ''}`} />
          {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword.message}</p> : null}
        </div>
      </div>

      <Button type="submit" loading={isSubmitting} className="mt-5">
        Update password
      </Button>
    </form>
  );
}
