'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { faArrowLeft, faEnvelope, faEnvelopeCircleCheck, faKey, faPaperPlane, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { forgotPasswordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { AuthCard, AuthHeading, ErrorBanner, StatusMedallion, TextField, useAuthEntrance } from './authUi';

export default function ForgotPasswordForm() {
  const rootRef = useRef(null);
  const [result, setResult] = useState(null);
  const [sentEmail, setSentEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  useAuthEntrance(rootRef, [Boolean(result)]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  async function requestReset(email) {
    return apiFetch('/api/auth/forgot-password', { method: 'POST', body: { email } });
  }

  async function onSubmit(values) {
    if (isSubmitting) return;
    setFormError('');
    try {
      const data = await requestReset(values.email);
      setSentEmail(values.email);
      setResent(false);
      setResult(data);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleResend() {
    if (resending || !sentEmail) return;
    setFormError('');
    setResending(true);
    try {
      const data = await requestReset(sentEmail);
      setResult(data);
      setResent(true);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setResending(false);
    }
  }

  if (result) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <div data-auth-animate>
            <StatusMedallion icon={faEnvelopeCircleCheck} />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">Check your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{result.message}</p>
            {sentEmail ? (
              <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-mint px-3.5 py-1.5 text-[13px] font-semibold text-softemerald">
                <Icon icon={faEnvelope} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{sentEmail}</span>
              </p>
            ) : null}
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              The link is single-use and expires soon. If you do not see the email, check your spam folder, then send
              a new link below.
            </p>
            {resent ? (
              <p className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-softemerald" role="status">
                A new reset link is on its way. Use the newest email — older links stop working.
              </p>
            ) : null}
            <ErrorBanner message={formError} className="mt-4" />
            {result.resetUrl ? (
              <div className="mt-4 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-4">
                <p className="text-[13px] font-semibold text-[#96690F]">Development mode: email delivery is not configured</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#96690F]">
                  Use this one-time reset link directly. It expires in 30 minutes.
                </p>
                <a href={result.resetUrl} className="link mt-2 inline-block break-all text-sm">
                  {result.resetUrl}
                </a>
              </div>
            ) : null}
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                loading={resending}
                disabled={resending}
                onClick={handleResend}
                className="h-12 flex-1 rounded-2xl"
              >
                {!resending ? <Icon icon={faRotateRight} className="h-4 w-4" /> : null}
                {resending ? 'Sending…' : 'Send a new link'}
              </Button>
              <Button href="/login" className="h-12 flex-1 rounded-2xl">
                Back to sign in
              </Button>
            </div>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setFormError('');
              }}
              className="mt-4 text-sm font-semibold text-emerald transition hover:text-softemerald hover:underline hover:underline-offset-4"
            >
              Use a different email
            </button>
          </div>
        </AuthCard>
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      <AuthHeading
        eyebrow="Password help"
        title="Forgot your password?"
        description="Enter the email linked to your FoodBridge account. We will send a single-use link to choose a new password."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6">
        <AuthCard className="space-y-5">
          <ErrorBanner message={formError} />
          <TextField
            id="forgot-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="Enter your registered email address"
            icon={faEnvelope}
            disabled={isSubmitting}
            error={errors.email?.message}
            {...register('email')}
          />
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="h-[52px] w-full rounded-2xl bg-gradient-to-r from-forest to-emerald text-[15px] font-bold shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]"
            size="lg"
          >
            {!isSubmitting ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
            {isSubmitting ? 'Sending reset link…' : 'Send reset link'}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted">
            <Icon icon={faKey} className="h-3.5 w-3.5 text-emerald" />
            For your safety, we never show whether an email is registered.
          </p>
        </AuthCard>
      </form>

      <p data-auth-animate className="mt-6 text-center text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="link inline-flex items-center gap-1.5">
          <Icon icon={faArrowLeft} className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
