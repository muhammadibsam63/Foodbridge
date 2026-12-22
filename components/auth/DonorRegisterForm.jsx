'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, MailCheck, UserPlus } from 'lucide-react';
import { donorRegisterFormSchema } from '@/lib/validation';
import { AREA_NAMES, DONOR_TYPES } from '@/lib/constants';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export default function DonorRegisterForm() {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(donorRegisterFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', donorType: 'Restaurant', phone: '', area: '', address: '', agree: false },
  });

  async function onSubmit(values) {
    setFormError('');
    const { confirmPassword: _confirm, ...payload } = values;
    try {
      const data = await apiFetch('/api/auth/register', { method: 'POST', body: { ...payload, accountType: 'donor' } });
      toast.success('Donor account created', 'Welcome to FoodBridge.');
      if (data.verifyUrl) {
        setDone({ verifyUrl: data.verifyUrl });
      } else {
        router.replace('/donor');
        router.refresh();
      }
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      }
      setFormError(err.message);
    }
  }

  if (done) {
    return (
      <div className="card animate-fadeUp p-7">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Your donor account is ready</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          We could not send a verification email because email delivery is not configured on this server. In this
          development environment you can verify your email directly:
        </p>
        <div className="mt-4 rounded-xl border border-line bg-canvas p-3">
          <a href={done.verifyUrl} className="link break-all text-sm">
            {done.verifyUrl}
          </a>
        </div>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Button href="/donor" className="flex-1">
            Continue to my dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button href={done.verifyUrl} variant="outline" className="flex-1">
            Verify email now
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeUp">
      <span className="eyebrow">Donor registration</span>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight text-ink">Start rescuing food</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Create a donor account for your restaurant, kitchen, event or household. It takes about two minutes.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-5 p-6 sm:p-7" noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}

        <div>
          <label htmlFor="donor-name" className="field-label">Full name</label>
          <input id="donor-name" autoComplete="name" placeholder="e.g. Ayesha Khan" {...register('name')} className={`field-input ${errors.name ? 'field-input-error' : ''}`} />
          {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
        </div>

        <div>
          <label htmlFor="donor-email" className="field-label">Email address</label>
          <input id="donor-email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} className={`field-input ${errors.email ? 'field-input-error' : ''}`} />
          {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="donor-password" className="field-label">Password</label>
            <div className="relative">
              <input
                id="donor-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="8+ characters, letter and number"
                {...register('password')}
                className={`field-input pr-11 ${errors.password ? 'field-input-error' : ''}`}
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password ? <p className="field-error">{errors.password.message}</p> : null}
          </div>
          <div>
            <label htmlFor="donor-confirm" className="field-label">Confirm password</label>
            <input id="donor-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat password" {...register('confirmPassword')} className={`field-input ${errors.confirmPassword ? 'field-input-error' : ''}`} />
            {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword.message}</p> : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="donor-type" className="field-label">Donor type</label>
            <select id="donor-type" {...register('donorType')} className={`field-input ${errors.donorType ? 'field-input-error' : ''}`}>
              {DONOR_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.donorType ? <p className="field-error">{errors.donorType.message}</p> : null}
          </div>
          <div>
            <label htmlFor="donor-phone" className="field-label">Mobile number</label>
            <input id="donor-phone" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" {...register('phone')} className={`field-input ${errors.phone ? 'field-input-error' : ''}`} />
            {errors.phone ? <p className="field-error">{errors.phone.message}</p> : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="donor-area" className="field-label">Area in Karachi</label>
            <select id="donor-area" {...register('area')} className={`field-input ${errors.area ? 'field-input-error' : ''}`} defaultValue="">
              <option value="" disabled>Select your area</option>
              {AREA_NAMES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            {errors.area ? <p className="field-error">{errors.area.message}</p> : null}
          </div>
          <div>
            <label htmlFor="donor-address" className="field-label">Kitchen / business address <span className="font-normal text-muted">(optional)</span></label>
            <input id="donor-address" autoComplete="street-address" placeholder="Street, building" {...register('address')} className={`field-input ${errors.address ? 'field-input-error' : ''}`} />
            {errors.address ? <p className="field-error">{errors.address.message}</p> : null}
          </div>
        </div>

        <label className={`flex items-start gap-3 rounded-xl border p-3.5 text-[13px] leading-relaxed ${errors.agree ? 'border-danger/50 bg-[#FDECEC]' : 'border-line bg-canvas'}`}>
          <input type="checkbox" {...register('agree')} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald" />
          <span className="text-ink/85">
            I will provide accurate food details, follow food safety rules, and understand that FoodBridge does not
            certify food as safe. Receiving organizations inspect every donation.
          </span>
        </label>
        {errors.agree ? <p className="field-error -mt-2">{errors.agree.message}</p> : null}

        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          {!isSubmitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : null}
          Create donor account
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald" aria-hidden="true" />
          You will be signed in right after registration.
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="link">Sign in</Link>
      </p>
    </div>
  );
}
