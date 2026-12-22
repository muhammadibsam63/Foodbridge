'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, KeyRound, MailCheck } from 'lucide-react';
import { forgotPasswordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';

export default function ForgotPasswordForm() {
  const [result, setResult] = useState(null);
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/forgot-password', { method: 'POST', body: values });
      setResult(data);
    } catch (err) {
      setFormError(err.message);
    }
  }

  if (result) {
    return (
      <div className="card animate-fadeUp p-7">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{result.message}</p>
        {result.resetUrl ? (
          <div className="mt-4 rounded-xl border border-[#F6E3B4] bg-[#FDF8EA] p-4">
            <p className="text-[13px] font-semibold text-[#7a5200]">Development mode: email delivery is not configured</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#7a5200]">Use this one-time reset link directly. It expires in 30 minutes.</p>
            <a href={result.resetUrl} className="link mt-2 inline-block break-all text-sm">
              {result.resetUrl}
            </a>
          </div>
        ) : null}
        <Button href="/login" variant="outline" className="mt-5 w-full">
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp">
      <span className="eyebrow">Password help</span>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight text-ink">Forgot your password?</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Enter the email linked to your FoodBridge account. We will send a single-use link to choose a new password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-5 p-6 sm:p-7" noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}
        <div>
          <label htmlFor="forgot-email" className="field-label">Email address</label>
          <input id="forgot-email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} className={`field-input ${errors.email ? 'field-input-error' : ''}`} />
          {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          {!isSubmitting ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : null}
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="link">
          Back to sign in
          <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
