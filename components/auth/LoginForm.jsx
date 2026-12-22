'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { loginSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export default function LoginForm({ next = '' }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.user) {
          router.replace(safeNext || data.home || '/');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router, safeNext]);

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/login', { method: 'POST', body: values });
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}`);
      router.replace(safeNext || data.redirectTo || '/');
      router.refresh();
    } catch (err) {
      setFormError(err.message);
    }
  }

  return (
    <div className="animate-fadeUp">
      <h1 className="font-display text-[30px] font-extrabold leading-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">Sign in to your FoodBridge account to continue.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-5 p-6 sm:p-7" noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}

        <div>
          <label htmlFor="login-email" className="field-label">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register('email')}
            className={`field-input ${errors.email ? 'field-input-error' : ''}`}
            aria-invalid={!!errors.email}
          />
          {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="field-label mb-0">Password</label>
            <Link href="/forgot-password" className="text-[13px] font-semibold text-emerald hover:text-forest">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              {...register('password')}
              className={`field-input pr-11 ${errors.password ? 'field-input-error' : ''}`}
              aria-invalid={!!errors.password}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:bg-canvas hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? <p className="field-error">{errors.password.message}</p> : null}
        </div>

        <Button type="submit" loading={isSubmitting || checking} className="w-full" size="lg">
          {!isSubmitting && !checking ? <LogIn className="h-4 w-4" aria-hidden="true" /> : null}
          {checking ? 'Checking session…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 text-center text-sm text-muted">
        New to FoodBridge?{' '}
        <Link href="/register" className="link">
          Create an account
        </Link>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2 text-[13px] text-muted">
        <Link href="/register/donor" className="font-medium text-ink hover:text-forest">Register as a donor</Link>
        <span className="text-muted/40">·</span>
        <Link href="/register/welfare" className="font-medium text-ink hover:text-forest">Register an organization</Link>
      </div>
    </div>
  );
}
