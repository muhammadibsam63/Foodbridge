'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, MailCheck, ShieldCheck } from 'lucide-react';
import { welfareRegisterFormSchema } from '@/lib/validation';
import { AREA_NAMES, CATEGORIES } from '@/lib/constants';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export default function WelfareRegisterForm() {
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
    resolver: zodResolver(welfareRegisterFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      orgName: '',
      regNumber: '',
      contactPerson: '',
      phone: '',
      area: '',
      address: '',
      capacityPerDay: undefined,
      foodTypes: [],
      description: '',
      website: '',
      agree: false,
    },
  });

  async function onSubmit(values) {
    setFormError('');
    const { confirmPassword: _confirm, ...payload } = values;
    try {
      const data = await apiFetch('/api/auth/register', { method: 'POST', body: { ...payload, accountType: 'welfare' } });
      toast.success('Organization registered', 'Your application is now waiting for admin verification.');
      if (data.verifyUrl) {
        setDone({ verifyUrl: data.verifyUrl });
      } else {
        router.replace('/welfare');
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
        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">Organization registered</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Your application is now waiting for admin verification. Email delivery is not configured on this server, so in
          this development environment you can verify your email directly:
        </p>
        <div className="mt-4 rounded-xl border border-line bg-canvas p-3">
          <a href={done.verifyUrl} className="link break-all text-sm">
            {done.verifyUrl}
          </a>
        </div>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Button href="/welfare" className="flex-1">
            Continue to dashboard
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
      <span className="eyebrow">Welfare organization registration</span>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight text-ink">Register your organization</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        A FoodBridge admin reviews every application. Once approved, your team can request and collect donations.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-6 p-6 sm:p-7" noValidate>
        {formError ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}

        <fieldset className="space-y-5">
          <legend className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-forest">
            <Building2 className="h-4 w-4" aria-hidden="true" /> Organization details
          </legend>
          <div>
            <label htmlFor="org-name" className="field-label">Organization name</label>
            <input id="org-name" placeholder="e.g. Al-Khidmat Community Kitchen" {...register('orgName')} className={`field-input ${errors.orgName ? 'field-input-error' : ''}`} />
            {errors.orgName ? <p className="field-error">{errors.orgName.message}</p> : null}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="org-reg" className="field-label">Registration number</label>
              <input id="org-reg" placeholder="NGO / trust / society number" {...register('regNumber')} className={`field-input ${errors.regNumber ? 'field-input-error' : ''}`} />
              {errors.regNumber ? <p className="field-error">{errors.regNumber.message}</p> : null}
            </div>
            <div>
              <label htmlFor="org-contact" className="field-label">Contact person</label>
              <input id="org-contact" placeholder="Person managing collections" {...register('contactPerson')} className={`field-input ${errors.contactPerson ? 'field-input-error' : ''}`} />
              {errors.contactPerson ? <p className="field-error">{errors.contactPerson.message}</p> : null}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="org-phone" className="field-label">Organization phone</label>
              <input id="org-phone" inputMode="tel" placeholder="0300 1234567" {...register('phone')} className={`field-input ${errors.phone ? 'field-input-error' : ''}`} />
              {errors.phone ? <p className="field-error">{errors.phone.message}</p> : null}
            </div>
            <div>
              <label htmlFor="org-capacity" className="field-label">Daily capacity (meals)</label>
              <input id="org-capacity" type="number" min="1" step="1" placeholder="e.g. 200" {...register('capacityPerDay', { valueAsNumber: true })} className={`field-input num ${errors.capacityPerDay ? 'field-input-error' : ''}`} />
              {errors.capacityPerDay ? <p className="field-error">{errors.capacityPerDay.message}</p> : null}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="org-area" className="field-label">Area in Karachi</label>
              <select id="org-area" {...register('area')} className={`field-input ${errors.area ? 'field-input-error' : ''}`} defaultValue="">
                <option value="" disabled>Select area</option>
                {AREA_NAMES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
              {errors.area ? <p className="field-error">{errors.area.message}</p> : null}
            </div>
            <div>
              <label htmlFor="org-address" className="field-label">Organization address</label>
              <input id="org-address" placeholder="Street, building, landmark" {...register('address')} className={`field-input ${errors.address ? 'field-input-error' : ''}`} />
              {errors.address ? <p className="field-error">{errors.address.message}</p> : null}
            </div>
          </div>
          <div>
            <label htmlFor="org-website" className="field-label">Website <span className="font-normal text-muted">(optional)</span></label>
            <input id="org-website" type="url" placeholder="https://…" {...register('website')} className={`field-input ${errors.website ? 'field-input-error' : ''}`} />
            {errors.website ? <p className="field-error">{errors.website.message}</p> : null}
          </div>
          <div>
            <label htmlFor="org-description" className="field-label">About your organization</label>
            <textarea id="org-description" rows={3} placeholder="Who you serve, where you operate, how you distribute food…" {...register('description')} className={`field-input resize-y ${errors.description ? 'field-input-error' : ''}`} />
            {errors.description ? <p className="field-error">{errors.description.message}</p> : null}
          </div>
          <div>
            <p className="field-label">Food types your organization can handle</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((category) => (
                <label key={category.value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px] font-medium text-ink transition has-[:checked]:border-emerald has-[:checked]:bg-mint/60 has-[:checked]:text-forest">
                  <input type="checkbox" value={category.value} {...register('foodTypes')} className="h-4 w-4 shrink-0 accent-emerald" />
                  {category.label}
                </label>
              ))}
            </div>
            {errors.foodTypes ? <p className="field-error">{errors.foodTypes.message}</p> : null}
          </div>
        </fieldset>

        <fieldset className="space-y-5 border-t border-line pt-6">
          <legend className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-forest">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Account details
          </legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="org-user-name" className="field-label">Your full name</label>
              <input id="org-user-name" autoComplete="name" {...register('name')} className={`field-input ${errors.name ? 'field-input-error' : ''}`} />
              {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
            </div>
            <div>
              <label htmlFor="org-email" className="field-label">Account email</label>
              <input id="org-email" type="email" autoComplete="email" placeholder="team@organization.org" {...register('email')} className={`field-input ${errors.email ? 'field-input-error' : ''}`} />
              {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="org-password" className="field-label">Password</label>
              <div className="relative">
                <input id="org-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="8+ characters, letter and number" {...register('password')} className={`field-input pr-11 ${errors.password ? 'field-input-error' : ''}`} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? <p className="field-error">{errors.password.message}</p> : null}
            </div>
            <div>
              <label htmlFor="org-confirm" className="field-label">Confirm password</label>
              <input id="org-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...register('confirmPassword')} className={`field-input ${errors.confirmPassword ? 'field-input-error' : ''}`} />
              {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword.message}</p> : null}
            </div>
          </div>
        </fieldset>

        <label className={`flex items-start gap-3 rounded-xl border p-3.5 text-[13px] leading-relaxed ${errors.agree ? 'border-danger/50 bg-[#FDECEC]' : 'border-line bg-canvas'}`}>
          <input type="checkbox" {...register('agree')} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald" />
          <span className="text-ink/85">
            I confirm the information above is accurate. Our organization will inspect every donation before use and
            follow safe food handling rules. I understand an admin must verify the organization before it can request
            food.
          </span>
        </label>
        {errors.agree ? <p className="field-error -mt-3">{errors.agree.message}</p> : null}

        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          {!isSubmitting ? <Building2 className="h-4 w-4" aria-hidden="true" /> : null}
          Submit organization application
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="link">Sign in</Link>
      </p>
    </div>
  );
}
