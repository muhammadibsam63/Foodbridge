'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';

export default function VerifyEmailPanel({ token = '' }) {
  const router = useRouter();
  const started = useRef(false);
  const [state, setState] = useState({ status: token ? 'loading' : 'missing', message: '' });

  useEffect(() => {
    if (started.current || !token) return;
    started.current = true;
    (async () => {
      try {
        const data = await apiFetch('/api/auth/verify-email', { method: 'POST', body: { token } });
        setState({ status: 'success', message: data.message || 'Your email is verified.' });
      } catch (err) {
        setState({ status: 'error', message: err.message || 'This verification link is invalid or has expired.' });
      }
    })();
  }, [token]);

  async function goToDashboard() {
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

  return (
    <div className="card animate-fadeUp p-7">
      {state.status === 'loading' ? (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-emerald-100 border-t-emerald" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Verifying your email…</h1>
          <p className="mt-2 text-sm text-muted">This takes a moment.</p>
        </div>
      ) : state.status === 'success' ? (
        <>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Email verified</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{state.message} Your account is fully set up.</p>
          <Button onClick={goToDashboard} className="mt-5 w-full">
            Continue
          </Button>
        </>
      ) : (
        <>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#B42E2E]">
            {state.status === 'missing' ? <MailCheck className="h-6 w-6" aria-hidden="true" /> : <AlertCircle className="h-6 w-6" aria-hidden="true" />}
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
            {state.status === 'missing' ? 'Verification link missing' : 'Link could not be verified'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {state.status === 'missing'
              ? 'Open the verification link from your email, or request a new link from your profile page after signing in.'
              : state.message}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button href="/login">Go to sign in</Button>
            <Button href="/contact" variant="outline">Contact support</Button>
          </div>
        </>
      )}
    </div>
  );
}
