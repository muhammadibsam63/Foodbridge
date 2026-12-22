'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { passwordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

const schema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });

export default function ResetPasswordForm({ token = '' }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', confirmPassword: '' } });

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/reset-password', { method: 'POST', body: { token, password: values.password } });
      setSuccess(true);
      toast.success('Password updated', data.message);
    } catch (err) {
      setFormError(err.message);
    }
  }

  if (!token) {
    return (
      <div className="card animate-fadeUp p-7">
        <h1 className="font-display text-2xl font-extrabold text-ink">Reset link missing</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">This page needs a valid reset link. Request a new one to continue.</p>
        <Button href="/forgot-password" className="mt-5 w-full">
          Request a new reset link
        </Button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="card animate-fadeUp p-7">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Password updated</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Your password was changed and older sessions on other devices were signed out. Sign in with your new password.
        </p>
        <Button onClick={() => router.push('/login')} className="mt-5 w-full">
          Go to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp">
      <span className="eyebrow">Choose a new password</span>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight text-ink">Reset your password</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">Use at least 8 characters with a letter and a number.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-5 p-6 sm:p-7" noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p>{formError}</p>
              <Link href="/forgot-password" className="mt-1 inline-block font-semibold underline">Request a new reset link</Link>
            </div>
          </div>
        ) : null}
        <div>
          <label htmlFor="reset-password" className="field-label">New password</label>
          <div className="relative">
            <input id="reset-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="New password" {...register('password')} className={`field-input pr-11 ${errors.password ? 'field-input-error' : ''}`} />
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? <p className="field-error">{errors.password.message}</p> : null}
        </div>
        <div>
          <label htmlFor="reset-confirm" className="field-label">Confirm new password</label>
          <input id="reset-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat new password" {...register('confirmPassword')} className={`field-input ${errors.confirmPassword ? 'field-input-error' : ''}`} />
          {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword.message}</p> : null}
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          {!isSubmitting ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : null}
          Update password
        </Button>
      </form>
    </div>
  );
}
