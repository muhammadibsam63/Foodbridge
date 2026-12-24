'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { faCircleCheck, faEye, faEyeSlash, faKey } from '@fortawesome/free-solid-svg-icons';
import { passwordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { FormAlert } from '@/components/dashboard/blocks';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });

// Display-only strength guidance from the typed value.
function strengthOf(value = '') {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong', 'Excellent'];
  return { score, label: labels[score] };
}

function PasswordField({ id, label, error, autoComplete, registration }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          {...registration}
          className={cn('field-input pr-11', error && 'field-input-error')}
          aria-invalid={!!error}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-soft hover:text-softemerald"
        >
          <Icon icon={visible ? faEyeSlash : faEye} className="h-4 w-4" />
        </button>
      </div>
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

export default function ChangePasswordCard() {
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  const newPassword = watch('newPassword') || '';
  const confirmPassword = watch('confirmPassword') || '';
  const strength = strengthOf(newPassword);
  const matches = confirmPassword.length > 0 && newPassword === confirmPassword;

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
      toast.error('Could not update password', err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card p-6" noValidate>
      <div className="flex items-center gap-3">
        <span className="icon-tile !h-10 !w-10 !rounded-xl">
          <Icon icon={faKey} className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold leading-tight text-ink">Change password</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">Changing your password signs out older sessions on other devices.</p>
        </div>
      </div>

      <FormAlert message={formError} className="mt-4" />

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <PasswordField
          id="cp-current"
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          registration={register('currentPassword')}
        />
        <div>
          <PasswordField
            id="cp-new"
            label="New password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            registration={register('newPassword')}
          />
          {newPassword ? (
            <div className="mt-2">
              <div className="flex gap-1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition',
                      i < strength.score ? (strength.score <= 2 ? 'bg-warn' : 'bg-fresh') : 'bg-line'
                    )}
                  />
                ))}
              </div>
              <p className="mt-1 text-[11px] font-medium text-muted">Strength: {strength.label}</p>
            </div>
          ) : null}
        </div>
        <div>
          <PasswordField
            id="cp-confirm"
            label="Confirm new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            registration={register('confirmPassword')}
          />
          {matches && !errors.confirmPassword ? (
            <p className="mt-1.5 flex items-center gap-1 text-[12px] font-medium text-emerald">
              <Icon icon={faCircleCheck} className="h-3.5 w-3.5" /> Passwords match
            </p>
          ) : null}
        </div>
      </div>

      <Button type="submit" loading={isSubmitting} className="mt-5 min-h-11">
        {isSubmitting ? 'Updating…' : 'Update password'}
      </Button>
    </form>
  );
}
