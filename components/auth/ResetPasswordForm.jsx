'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { faCircleCheck, faKey, faLinkSlash, faLock, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { passwordSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import {
  AuthCard,
  AuthHeading,
  ErrorBanner,
  PasswordChecklist,
  PasswordField,
  PasswordStrength,
  StatusMedallion,
  useAuthEntrance,
} from './authUi';

const schema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export default function ResetPasswordForm({ token = '' }) {
  const router = useRouter();
  const toast = useToast();
  const rootRef = useRef(null);
  const [formError, setFormError] = useState('');
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [success, setSuccess] = useState(false);

  useAuthEntrance(rootRef, [success, linkInvalid]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', confirmPassword: '' } });
  const passwordValue = watch('password') || '';

  async function onSubmit(values) {
    if (isSubmitting) return;
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password: values.password },
      });
      setSuccess(true);
      toast.success('Password updated', data.message);
    } catch (err) {
      // Expired / already-used / invalid tokens come back as a client error:
      // swap the form for a clear recovery state instead of a dead end.
      if (err.status && err.status >= 400 && err.status < 500) {
        setLinkInvalid(true);
      }
      setFormError(err.message);
    }
  }

  if (!token) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <div data-auth-animate>
            <StatusMedallion icon={faLinkSlash} tone="amber" />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">Reset link missing</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              This page needs a valid reset link from your email. Request a new one and we will send it right away.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button href="/forgot-password" className="h-12 flex-1 rounded-2xl">
                Request a new reset link
              </Button>
              <Button href="/login" variant="outline" className="h-12 flex-1 rounded-2xl">
                Back to sign in
              </Button>
            </div>
          </div>
        </AuthCard>
      </div>
    );
  }

  if (success) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <div data-auth-animate>
            <StatusMedallion icon={faCircleCheck} />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">Password updated</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your password was changed and older sessions on other devices were signed out. Sign in with your new
              password.
            </p>
            <Button onClick={() => router.push('/login')} className="mt-6 h-12 w-full rounded-2xl" size="lg">
              Go to sign in
            </Button>
          </div>
        </AuthCard>
      </div>
    );
  }

  if (linkInvalid) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <div data-auth-animate>
            <StatusMedallion icon={faTriangleExclamation} tone="red" />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">
              This reset link no longer works
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {formError || 'The link may have expired or already been used.'} Reset links are single-use and expire
              after 30 minutes. Request a fresh link to continue.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Button href="/forgot-password" className="h-12 flex-1 rounded-2xl">
                Request a new reset link
              </Button>
              <Button href="/login" variant="outline" className="h-12 flex-1 rounded-2xl">
                Back to sign in
              </Button>
            </div>
          </div>
        </AuthCard>
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      <AuthHeading
        eyebrow="Choose a new password"
        title="Reset your password"
        description="Pick a strong password you have not used on FoodBridge before."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6">
        <AuthCard className="space-y-5">
          <ErrorBanner message={formError}>
            <Link href="/forgot-password" className="mt-1 inline-block font-semibold underline underline-offset-4">
              Request a new reset link
            </Link>
          </ErrorBanner>
          <div>
            <PasswordField
              id="reset-password"
              label="New password"
              autoComplete="new-password"
              placeholder="Enter your new password"
              icon={faLock}
              disabled={isSubmitting}
              show={showPassword}
              onToggleShow={() => setShowPassword((v) => !v)}
              error={errors.password?.message}
              {...register('password')}
            />
            <PasswordStrength value={passwordValue} />
            <PasswordChecklist value={passwordValue} />
          </div>
          <PasswordField
            id="reset-confirm"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            icon={faKey}
            disabled={isSubmitting}
            show={showConfirmPassword}
            onToggleShow={() => setShowConfirmPassword((v) => !v)}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="h-[52px] w-full rounded-2xl bg-gradient-to-r from-forest to-emerald text-[15px] font-bold shadow-[0_14px_30px_-12px_rgba(7,92,66,0.55)]"
            size="lg"
          >
            {!isSubmitting ? <Icon icon={faLock} className="h-4 w-4" /> : null}
            {isSubmitting ? 'Updating password…' : 'Update password'}
          </Button>
        </AuthCard>
      </form>

      <p data-auth-animate className="mt-6 text-center text-sm text-muted">
        Remembered your password?{' '}
        <Link href="/login" className="link">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
