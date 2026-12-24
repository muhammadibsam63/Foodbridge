'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faArrowRight,
  faCircleCheck,
  faCircleNotch,
  faEnvelope,
  faEnvelopeCircleCheck,
  faPaperPlane,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { resendVerificationSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { AuthCard, ErrorBanner, StatusMedallion, TextField, useAuthEntrance } from './authUi';

export default function VerifyEmailPanel({ token = '' }) {
  const router = useRouter();
  const rootRef = useRef(null);
  const started = useRef(false);
  const [state, setState] = useState({ status: token ? 'loading' : 'missing', message: '' });
  const [continuing, setContinuing] = useState(false);
  const [resendResult, setResendResult] = useState(null);
  const [resendError, setResendError] = useState('');

  useAuthEntrance(rootRef, [state.status]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resendVerificationSchema), defaultValues: { email: '' } });

  useEffect(() => {
    if (started.current || !token) return;
    started.current = true;
    (async () => {
      try {
        const data = await apiFetch('/api/auth/verify-email', { method: 'POST', body: { token } });
        setState({ status: 'success', message: data.message || 'Your email is verified.' });
      } catch (err) {
        setState({
          status: 'error',
          message: err.message || 'This verification link is invalid or has expired.',
        });
      }
    })();
  }, [token]);

  async function goToDashboard() {
    if (continuing) return;
    setContinuing(true);
    try {
      const data = await apiFetch('/api/auth/me');
      if (data.user) {
        router.push(data.home || '/');
        return;
      }
    } catch {
      /* fall back to login */
    }
    router.push('/login');
  }

  async function onResend(values) {
    if (isSubmitting) return;
    setResendError('');
    setResendResult(null);
    try {
      const data = await apiFetch('/api/auth/resend-verification', { method: 'POST', body: values });
      setResendResult(data);
    } catch (err) {
      setResendError(err.message);
    }
  }

  return (
    <div ref={rootRef}>
      <AuthCard className="p-6 sm:p-8">
        {state.status === 'loading' ? (
          <div className="flex flex-col items-center py-8 text-center" role="status" aria-live="polite">
            <StatusMedallion icon={faCircleNotch} spin />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">
              Verifying your email…
            </h1>
            <p className="mt-2 text-sm text-muted">This takes a moment. Please keep this page open.</p>
          </div>
        ) : state.status === 'success' ? (
          <div data-auth-animate>
            <StatusMedallion icon={faCircleCheck} />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">Email verified</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {state.message} Your account is fully set up.
            </p>
            <Button
              onClick={goToDashboard}
              loading={continuing}
              disabled={continuing}
              className="mt-6 h-12 w-full rounded-2xl"
              size="lg"
            >
              Continue
              {!continuing ? <Icon icon={faArrowRight} className="h-4 w-4" /> : null}
            </Button>
          </div>
        ) : (
          <div data-auth-animate>
            <StatusMedallion
              icon={state.status === 'missing' ? faEnvelopeCircleCheck : faTriangleExclamation}
              tone={state.status === 'missing' ? 'amber' : 'red'}
            />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">
              {state.status === 'missing' ? 'Verification link missing' : 'Link could not be verified'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {state.status === 'missing'
                ? 'Open the verification link from your email, or ask for a new link below.'
                : `${state.message} Verification links expire after 24 hours — ask for a fresh one below.`}
            </p>

            <div className="mt-6 border-t border-line pt-6">
              <h2 className="font-display text-[16px] font-extrabold text-ink">Send a new verification link</h2>
              {resendResult ? (
                <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-softemerald" role="status">
                  <p>{resendResult.message}</p>
                  {resendResult.verifyUrl ? (
                    <>
                      <p className="mt-2 text-[13px] font-semibold text-[#96690F]">
                        Development mode: email delivery is not configured. Use this link directly:
                      </p>
                      <a href={resendResult.verifyUrl} className="link mt-1 inline-block break-all text-sm">
                        {resendResult.verifyUrl}
                      </a>
                    </>
                  ) : null}
                </div>
              ) : null}
              <form onSubmit={handleSubmit(onResend)} noValidate className="mt-4 space-y-4">
                <ErrorBanner message={resendError} />
                <TextField
                  id="verify-resend-email"
                  label="Account email"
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
                  className="h-12 w-full rounded-2xl"
                  size="lg"
                >
                  {!isSubmitting ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
                  {isSubmitting ? 'Sending link…' : 'Send verification link'}
                </Button>
              </form>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Button href="/login" variant="outline" className="h-12 flex-1 rounded-2xl">
                Go to sign in
              </Button>
              <Button href="/contact" variant="ghost" className="h-12 flex-1 rounded-2xl">
                Contact support
              </Button>
            </div>
            <p className="mt-4 text-center text-[13px] text-muted">
              Welfare organization waiting on approval?{' '}
              <Link href="/account-status" className="link">
                Check account status
              </Link>
            </p>
          </div>
        )}
      </AuthCard>
    </div>
  );
}
