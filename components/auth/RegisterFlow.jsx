'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faArrowLeft,
  faArrowRight,
  faBuilding,
  faCheck,
  faCircleCheck,
  faClock,
  faEnvelope,
  faEnvelopeCircleCheck,
  faGlobe,
  faIdCard,
  faLocationDot,
  faLock,
  faPen,
  faPhone,
  faShieldHalved,
  faStore,
  faTruckFast,
  faUser,
  faUserPlus,
  faUsers,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import { z } from 'zod';
import {
  donorRegisterFormSchema,
  emailSchema,
  passwordSchema,
  phoneSchema,
  welfareRegisterFormSchema,
} from '@/lib/validation';
import { AREA_NAMES, CATEGORIES, DONOR_TYPES, VEHICLE_TYPES, categoryLabel } from '@/lib/constants';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { gsap } from '@/components/anim/gsap';
import {
  AuthCard,
  AuthHeading,
  ErrorBanner,
  PasswordChecklist,
  PasswordField,
  PasswordStrength,
  SelectField,
  StatusMedallion,
  StepProgress,
  TextField,
  TextareaField,
  prefersReducedMotion,
  shakeElement,
  useAuthEntrance,
} from './authUi';
import { cn } from '@/utils/cn';

const STEP_LABELS = ['Account type', 'Account', 'Details', 'Review'];

// Volunteer registration schema (kept local so the auth UI does not depend on
// a lib export landing in the same batch).
const volunteerRegisterFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.').max(80, 'Name is too long.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    phone: phoneSchema,
    area: z.string().refine((v) => AREA_NAMES.includes(v), { message: 'Choose your area in Karachi.' }),
    vehicleType: z.string().trim().max(60).optional().default(''),
    availability: z.string().trim().max(120, 'Availability is too long.').optional().default(''),
    address: z.string().trim().max(240, 'Address is too long.').optional().default(''),
    agree: z.literal(true, { errorMap: () => ({ message: 'You must accept the food safety and platform rules.' }) }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

const ACCOUNT_FIELDS = ['name', 'email', 'password', 'confirmPassword'];
const DETAIL_FIELDS = {
  donor: ['donorType', 'phone', 'area', 'address'],
  volunteer: ['phone', 'area', 'vehicleType', 'availability', 'address'],
  welfare: [
    'orgName',
    'regNumber',
    'contactPerson',
    'phone',
    'capacityPerDay',
    'area',
    'address',
    'website',
    'description',
    'foodTypes',
  ],
};

const TYPE_CARDS = [
  {
    type: 'donor',
    icon: faUtensils,
    title: 'I want to donate food',
    description:
      'For restaurants, hotels, caterers, bakeries, grocery stores, event organizers and households.',
    points: ['List surplus food in minutes', 'Approve pickup requests yourself', 'Signed in right after registering'],
    badge: 'Start in minutes',
    iconClasses: 'bg-forest text-cream',
  },
  {
    type: 'welfare',
    icon: faBuilding,
    title: 'I represent a welfare organization',
    description:
      'For charities, community kitchens, trusts and relief teams that collect and distribute food.',
    points: ['Browse and request donations', 'Collect with one-time pickup codes', 'Admin verification before requesting'],
    badge: 'Admin verification',
    iconClasses: 'bg-emerald text-white',
  },
  {
    type: 'volunteer',
    icon: faTruckFast,
    title: 'I want to volunteer',
    description:
      'For individuals who can collect surplus food from donors and deliver it to welfare organizations.',
    points: ['Get pickup and delivery tasks near you', 'Update each step from your phone', 'Admin approval before your first task'],
    badge: 'Admin approval',
    iconClasses: 'bg-[#075C42] text-white',
  },
];

function defaultsFor(type, common = {}) {
  const base = { name: '', email: '', password: '', confirmPassword: '', agree: false, ...common };
  if (type === 'volunteer') {
    return { ...base, phone: '', area: '', vehicleType: '', availability: '', address: '' };
  }
  if (type === 'welfare') {
    return {
      ...base,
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
    };
  }
  return { ...base, donorType: 'Restaurant', phone: '', area: '', address: '' };
}

const STEP_COPY = {
  1: {
    eyebrow: 'Create your account',
    title: 'How will you use FoodBridge?',
    description: 'Choose the account type that fits you. You can only pick one role per account.',
  },
  2: {
    eyebrow: 'Account details',
    title: 'Set up your sign-in',
    description: 'Your name, email and a password. You will use these to sign in.',
  },
  3: {
    donor: {
      eyebrow: 'Donor details',
      title: 'Tell us about your kitchen',
      description: 'This helps verified organizations plan safe, quick pickups.',
    },
    volunteer: {
      eyebrow: 'Volunteer details',
      title: 'Tell us how you can help',
      description: 'Your area, transport and availability help organizations assign pickups near you.',
    },
    welfare: {
      eyebrow: 'Organization details',
      title: 'Tell us about your organization',
      description: 'A FoodBridge admin reviews every application before it can request food.',
    },
  },
  4: {
    eyebrow: 'Review and finish',
    title: 'Check everything looks right',
    description: 'You can go back and change any detail before creating your account.',
  },
};

export default function RegisterFlow({ initialType = null }) {
  const router = useRouter();
  const toast = useToast();
  const rootRef = useRef(null);
  const stepRef = useRef(null);
  const headingRef = useRef(null);
  const prevStepRef = useRef(null);

  const [type, setType] = useState(initialType);
  const [step, setStep] = useState(initialType ? 2 : 1);
  const [furthest, setFurthest] = useState(initialType ? 2 : 1);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [done, setDone] = useState(null);

  useAuthEntrance(rootRef);

  const form = useForm({
    resolver: zodResolver(
      type === 'welfare'
        ? welfareRegisterFormSchema
        : type === 'volunteer'
          ? volunteerRegisterFormSchema
          : donorRegisterFormSchema
    ),
    defaultValues: defaultsFor(initialType || 'donor'),
  });
  const {
    register,
    handleSubmit,
    trigger,
    setError,
    clearErrors,
    getValues,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = form;
  const values = watch();
  const isWelfare = type === 'welfare';
  const isVolunteer = type === 'volunteer';

  // Step transition + move focus to the step heading (not on first mount).
  useEffect(() => {
    if (prevStepRef.current === null) {
      prevStepRef.current = step;
      return;
    }
    const direction = step > prevStepRef.current ? 1 : -1;
    prevStepRef.current = step;
    if (stepRef.current && !prefersReducedMotion()) {
      gsap.from(stepRef.current, {
        x: 26 * direction,
        opacity: 0,
        duration: 0.38,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }
    headingRef.current?.focus({ preventScroll: true });
    rootRef.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [step]);

  function goToStep(next) {
    setFormError('');
    setStep(next);
    setFurthest((current) => Math.max(current, next));
  }

  function chooseType(nextType) {
    if (nextType === type) return;
    const current = getValues();
    const common = {
      name: current.name || '',
      email: current.email || '',
      password: current.password || '',
      confirmPassword: current.confirmPassword || '',
      agree: false,
    };
    setType(nextType);
    reset(defaultsFor(nextType, common));
    setFurthest((current) => Math.min(current, 2));
  }

  function stepForField(field) {
    if (ACCOUNT_FIELDS.includes(field)) return 2;
    if (type && DETAIL_FIELDS[type].includes(field)) return 3;
    return 4;
  }

  async function handleContinue() {
    setFormError('');
    if (step === 1) {
      if (!type) {
        shakeElement(stepRef.current);
        return;
      }
      goToStep(2);
      return;
    }
    const fields = step === 2 ? ACCOUNT_FIELDS : DETAIL_FIELDS[type];
    const valid = await trigger(fields, { shouldFocus: true });
    if (step === 2) {
      const { password, confirmPassword } = getValues();
      if (password && confirmPassword && password !== confirmPassword) {
        setError('confirmPassword', { type: 'manual', message: 'Passwords do not match.' });
        shakeElement(stepRef.current);
        return;
      }
    }
    if (!valid) {
      shakeElement(stepRef.current);
      return;
    }
    clearErrors();
    goToStep(step + 1);
  }

  function onInvalid(fieldErrors) {
    const firstStep = Math.min(...Object.keys(fieldErrors).map(stepForField));
    shakeElement(stepRef.current);
    if (firstStep < step) goToStep(firstStep);
  }

  async function onSubmit(submitted) {
    if (isSubmitting) return;
    setFormError('');
    const { confirmPassword: _confirm, ...payload } = submitted;
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: { ...payload, accountType: type },
      });
      if (isWelfare) {
        toast.success('Organization registered', 'Your application is now waiting for admin verification.');
      } else if (isVolunteer) {
        toast.success('Volunteer registered', 'Your account is waiting for admin approval.');
      } else {
        toast.success('Donor account created', 'Welcome to FoodBridge.');
      }
      if (data.verifyUrl) {
        setDone({ verifyUrl: data.verifyUrl });
      } else {
        router.replace(data.redirectTo || (isWelfare ? '/welfare' : isVolunteer ? '/volunteer' : '/donor'));
        router.refresh();
      }
    } catch (err) {
      if (err.fields) {
        const entries = Object.entries(err.fields);
        entries.forEach(([field, message]) => setError(field, { type: 'server', message }));
        const firstStep = Math.min(...entries.map(([field]) => stepForField(field)));
        if (firstStep < step) goToStep(firstStep);
      }
      setFormError(err.message);
      shakeElement(stepRef.current);
    }
  }

  if (done) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <StatusMedallion icon={faEnvelopeCircleCheck} />
          <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">
            {isWelfare ? 'Organization registered' : isVolunteer ? 'Volunteer account created' : 'Your donor account is ready'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {isWelfare
              ? 'Your application is now waiting for admin verification. Email delivery is not configured on this server, so in this development environment you can verify your email directly:'
              : isVolunteer
                ? 'Your volunteer account is waiting for admin approval. Email delivery is not configured on this server, so in this development environment you can verify your email directly:'
                : 'We could not send a verification email because email delivery is not configured on this server. In this development environment you can verify your email directly:'}
          </p>
          <div className="mt-4 break-all rounded-2xl border border-line bg-canvas p-3.5">
            <a href={done.verifyUrl} className="link text-sm">
              {done.verifyUrl}
            </a>
          </div>
          {isWelfare ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] px-4 py-3 text-sm text-[#96690F]">
              <Icon icon={faClock} className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Verification is <strong>pending</strong>. You can browse now, and request food once an admin
                approves your organization.{' '}
                <Link href="/account-status?status=pending" className="font-semibold underline underline-offset-4">
                  See what happens next
                </Link>
              </p>
            </div>
          ) : null}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Button href={isWelfare ? '/welfare' : isVolunteer ? '/volunteer' : '/donor'} className="h-12 flex-1 rounded-2xl">
              {isWelfare || isVolunteer ? 'Continue to dashboard' : 'Continue to my dashboard'}
              <Icon icon={faArrowRight} className="h-4 w-4" />
            </Button>
            <Button href={done.verifyUrl} variant="outline" className="h-12 flex-1 rounded-2xl">
              Verify email now
            </Button>
          </div>
        </AuthCard>
      </div>
    );
  }

  const copy = step === 3 ? STEP_COPY[3][type || 'donor'] : STEP_COPY[step];

  const reviewRows = isVolunteer
    ? [
        { step: 2, label: 'Account', rows: [['Full name', values.name], ['Email', values.email], ['Password', '••••••••']] },
        {
          step: 3,
          label: 'Volunteer details',
          rows: [
            ['Mobile number', values.phone],
            ['Area', values.area],
            ['Transport', values.vehicleType],
            ['Availability', values.availability],
            ['Address', values.address],
          ],
        },
      ]
    : isWelfare
      ? [
        { step: 2, label: 'Account', rows: [['Your name', values.name], ['Email', values.email], ['Password', '••••••••']] },
        {
          step: 3,
          label: 'Organization',
          rows: [
            ['Organization', values.orgName],
            ['Registration number', values.regNumber],
            ['Contact person', values.contactPerson],
            ['Phone', values.phone],
            ['Daily capacity', values.capacityPerDay ? `${values.capacityPerDay} meals` : ''],
            ['Area', values.area],
            ['Address', values.address],
            ['Website', values.website],
            ['Food types', (values.foodTypes || []).map(categoryLabel).join(', ')],
            ['About', values.description],
          ],
        },
      ]
    : [
        { step: 2, label: 'Account', rows: [['Full name', values.name], ['Email', values.email], ['Password', '••••••••']] },
        {
          step: 3,
          label: 'Donor details',
          rows: [
            ['Donor type', values.donorType],
            ['Mobile number', values.phone],
            ['Area', values.area],
            ['Address', values.address],
          ],
        },
      ];

  return (
    <div ref={rootRef}>
      <div ref={headingRef} tabIndex={-1} className="outline-none">
        <AuthHeading eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />
      </div>

      <div data-auth-animate className="mt-6 rounded-3xl border border-line bg-graphite/80 px-4 py-4 shadow-soft backdrop-blur sm:px-6">
        <StepProgress steps={STEP_LABELS} current={step} furthest={furthest} onSelect={goToStep} />
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="mt-5">
        <AuthCard>
          <div ref={stepRef} className="relative space-y-5">
            <ErrorBanner message={formError} />

            {step === 1 ? (
              <div role="radiogroup" aria-label="Account type" className="space-y-3.5">
                {TYPE_CARDS.map((card) => {
                  const selected = type === card.type;
                  return (
                    <button
                      key={card.type}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => chooseType(card.type)}
                      className={cn(
                        'group flex w-full min-w-0 items-start gap-4 rounded-3xl border bg-gradient-to-br from-graphite to-canvas p-5 text-left transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald/25 sm:p-6',
                        selected
                          ? 'border-emerald shadow-lift ring-4 ring-emerald/15'
                          : 'border-line hover:border-emerald/40 hover:shadow-lift'
                      )}
                    >
                      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', card.iconClasses)}>
                        <Icon icon={card.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-[17px] font-extrabold leading-tight text-ink">{card.title}</span>
                          <span className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-softemerald">
                            {card.badge}
                          </span>
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-muted">{card.description}</span>
                        <span className="mt-3 block space-y-1.5">
                          {card.points.map((point) => (
                            <span key={point} className="flex items-center gap-2 text-[13px] font-medium text-ink/85">
                              <Icon icon={faCircleCheck} className="h-3.5 w-3.5 shrink-0 text-emerald" />
                              {point}
                            </span>
                          ))}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition',
                          selected ? 'border-emerald bg-emerald text-white' : 'border-line bg-graphite text-transparent'
                        )}
                        aria-hidden="true"
                      >
                        <Icon icon={faCheck} className="h-3 w-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <TextField
                  id="register-name"
                  label={isWelfare ? 'Your full name' : 'Full name'}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  icon={faUser}
                  disabled={isSubmitting}
                  error={errors.name?.message}
                  {...register('name')}
                />
                <TextField
                  id="register-email"
                  label={isWelfare ? 'Account email' : 'Email address'}
                  type="email"
                  autoComplete="email"
                  placeholder={isWelfare ? 'Enter your organization email address' : 'Enter your email address'}
                  icon={faEnvelope}
                  disabled={isSubmitting}
                  error={errors.email?.message}
                  {...register('email')}
                />
                <div>
                  <PasswordField
                    id="register-password"
                    label="Password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    icon={faLock}
                    disabled={isSubmitting}
                    show={showPassword}
                    onToggleShow={() => setShowPassword((v) => !v)}
                    error={errors.password?.message}
                    {...register('password')}
                  />
                  <PasswordStrength value={values.password || ''} />
                  <PasswordChecklist value={values.password || ''} />
                </div>
                <PasswordField
                  id="register-confirm"
                  label="Confirm password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  icon={faLock}
                  disabled={isSubmitting}
                  show={showConfirmPassword}
                  onToggleShow={() => setShowConfirmPassword((v) => !v)}
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
              </div>
            ) : null}

            {step === 3 && !isWelfare && !isVolunteer ? (
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <SelectField
                    id="donor-type"
                    label="Donor type"
                    disabled={isSubmitting}
                    error={errors.donorType?.message}
                    {...register('donorType')}
                  >
                    {DONOR_TYPES.map((donorType) => (
                      <option key={donorType} value={donorType}>
                        {donorType}
                      </option>
                    ))}
                  </SelectField>
                  <TextField
                    id="donor-phone"
                    label="Mobile number"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Enter your mobile number, e.g. 0300 1234567"
                    icon={faPhone}
                    disabled={isSubmitting}
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                </div>
                <SelectField
                  id="donor-area"
                  label="Area in Karachi"
                  disabled={isSubmitting}
                  error={errors.area?.message}
                  {...register('area')}
                >
                  <option value="" disabled>
                    Select your area
                  </option>
                  {AREA_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </SelectField>
                <TextField
                  id="donor-address"
                  label="Kitchen / business address"
                  optional
                  autoComplete="street-address"
                  placeholder="Enter your street and building (optional)"
                  icon={faLocationDot}
                  disabled={isSubmitting}
                  hint="You can add or change this later from your profile."
                  error={errors.address?.message}
                  {...register('address')}
                />
                <p className="flex items-start gap-2.5 rounded-2xl bg-soft px-4 py-3 text-[13px] leading-relaxed text-muted">
                  <Icon icon={faStore} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                  Restaurants, hotels, caterers, bakeries, stores, events and households can all donate. Listing
                  food takes about two minutes.
                </p>
              </div>
            ) : null}

            {step === 3 && isVolunteer ? (
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="volunteer-phone"
                    label="Mobile number"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Enter your mobile number, e.g. 0300 1234567"
                    icon={faPhone}
                    disabled={isSubmitting}
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                  <SelectField
                    id="volunteer-area"
                    label="Area in Karachi"
                    disabled={isSubmitting}
                    error={errors.area?.message}
                    {...register('area')}
                  >
                    <option value="" disabled>
                      Select your area
                    </option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <SelectField
                    id="volunteer-vehicle"
                    label="Transport"
                    optional
                    disabled={isSubmitting}
                    error={errors.vehicleType?.message}
                    {...register('vehicleType')}
                  >
                    <option value="">Select transport (optional)</option>
                    {VEHICLE_TYPES.map((vehicle) => (
                      <option key={vehicle} value={vehicle}>
                        {vehicle}
                      </option>
                    ))}
                    <option value="On foot">On foot</option>
                  </SelectField>
                  <TextField
                    id="volunteer-availability"
                    label="Availability"
                    optional
                    placeholder="e.g. Weekdays after 5 pm, weekends"
                    icon={faClock}
                    disabled={isSubmitting}
                    error={errors.availability?.message}
                    {...register('availability')}
                  />
                </div>
                <TextField
                  id="volunteer-address"
                  label="Home address"
                  optional
                  autoComplete="street-address"
                  placeholder="Enter your street and building (optional)"
                  icon={faLocationDot}
                  disabled={isSubmitting}
                  hint="Only used to plan nearby pickups. It is never shown publicly."
                  error={errors.address?.message}
                  {...register('address')}
                />
                <p className="flex items-start gap-2.5 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] px-4 py-3 text-[13px] leading-relaxed text-[#96690F]">
                  <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
                  An admin approves every volunteer. Your account stays <strong>pending</strong> until it is
                  approved — organizations can assign you tasks after that.
                </p>
              </div>
            ) : null}

            {step === 3 && isWelfare ? (
              <div className="space-y-5">
                <TextField
                  id="org-name"
                  label="Organization name"
                  placeholder="Enter your organization name"
                  icon={faBuilding}
                  disabled={isSubmitting}
                  error={errors.orgName?.message}
                  {...register('orgName')}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="org-reg"
                    label="Registration number"
                    placeholder="Enter your NGO, trust or society registration number"
                    icon={faIdCard}
                    disabled={isSubmitting}
                    error={errors.regNumber?.message}
                    {...register('regNumber')}
                  />
                  <TextField
                    id="org-contact"
                    label="Contact person"
                    placeholder="Enter the name of the person managing collections"
                    icon={faUser}
                    disabled={isSubmitting}
                    error={errors.contactPerson?.message}
                    {...register('contactPerson')}
                  />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="org-phone"
                    label="Organization phone"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Enter your mobile number, e.g. 0300 1234567"
                    icon={faPhone}
                    disabled={isSubmitting}
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                  <TextField
                    id="org-capacity"
                    label="Daily capacity (meals)"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    placeholder="Enter meals you can serve per day, e.g. 200"
                    icon={faUsers}
                    disabled={isSubmitting}
                    error={errors.capacityPerDay?.message}
                    {...register('capacityPerDay', { valueAsNumber: true })}
                  />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <SelectField
                    id="org-area"
                    label="Area in Karachi"
                    disabled={isSubmitting}
                    error={errors.area?.message}
                    {...register('area')}
                  >
                    <option value="" disabled>
                      Select area
                    </option>
                    {AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </SelectField>
                  <TextField
                    id="org-address"
                    label="Organization address"
                    placeholder="Enter street, building and a nearby landmark"
                    icon={faLocationDot}
                    disabled={isSubmitting}
                    error={errors.address?.message}
                    {...register('address')}
                  />
                </div>
                <TextField
                  id="org-website"
                  label="Website"
                  optional
                  type="url"
                  inputMode="url"
                  placeholder="Enter your website address, e.g. https://example.org"
                  icon={faGlobe}
                  disabled={isSubmitting}
                  error={errors.website?.message}
                  {...register('website')}
                />
                <TextareaField
                  id="org-description"
                  label="About your organization"
                  rows={3}
                  placeholder="Tell us who you serve, where you operate and how you distribute food"
                  disabled={isSubmitting}
                  error={errors.description?.message}
                  {...register('description')}
                />
                <fieldset>
                  <legend className="field-label">Food types your organization can handle</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {CATEGORIES.map((category) => (
                      <label
                        key={category.value}
                        className="flex cursor-pointer items-center gap-2 rounded-2xl border border-line bg-canvas px-3 py-2.5 text-[13px] font-medium text-ink transition has-[:checked]:border-emerald has-[:checked]:bg-mint/60 has-[:checked]:text-softemerald has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald/40"
                      >
                        <input
                          type="checkbox"
                          value={category.value}
                          disabled={isSubmitting}
                          aria-invalid={errors.foodTypes ? 'true' : undefined}
                          {...register('foodTypes')}
                          className="h-4 w-4 shrink-0 accent-emerald"
                        />
                        {category.label}
                      </label>
                    ))}
                  </div>
                  {errors.foodTypes ? (
                    <p className="field-error" role="alert">
                      {errors.foodTypes.message}
                    </p>
                  ) : null}
                </fieldset>
                <p className="flex items-start gap-2.5 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] px-4 py-3 text-[13px] leading-relaxed text-[#96690F]">
                  <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
                  An admin verifies every organization. Your account stays <strong>pending</strong> until it is
                  approved — you can browse donations in the meantime.
                </p>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3 rounded-2xl bg-soft px-4 py-3.5">
                  <span className="icon-tile">
                    <Icon icon={isWelfare ? faBuilding : isVolunteer ? faTruckFast : faUtensils} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[15px] font-extrabold text-ink">
                      {isWelfare ? 'Welfare organization account' : isVolunteer ? 'Volunteer account' : 'Donor account'}
                    </p>
                    <p className="text-[13px] text-muted">
                      {isWelfare
                        ? 'Admin verification is required before requesting food.'
                        : isVolunteer
                          ? 'Admin approval is required before your first task.'
                          : 'You will be signed in right after registration.'}
                    </p>
                  </div>
                </div>

                {reviewRows.map((group) => (
                  <section key={group.label} aria-label={`${group.label} summary`} className="rounded-2xl border border-line">
                    <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-2.5">
                      <h2 className="text-[13px] font-bold uppercase tracking-wider text-softemerald">{group.label}</h2>
                      <button
                        type="button"
                        onClick={() => goToStep(group.step)}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-semibold text-emerald transition hover:bg-mint hover:text-softemerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/40 disabled:opacity-50"
                      >
                        <Icon icon={faPen} className="h-3 w-3" />
                        Edit
                      </button>
                    </div>
                    <dl className="divide-y divide-line px-4">
                      {group.rows.map(([label, value]) => (
                        <div key={label} className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] gap-3 py-2.5 text-sm">
                          <dt className="font-medium text-muted">{label}</dt>
                          <dd className="min-w-0 break-words font-medium text-ink">{value || 'Not provided'}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}

                <div>
                  <label
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-[13.5px] leading-relaxed transition',
                      errors.agree ? 'border-danger/50 bg-[#FBEAE7]' : 'border-line bg-canvas hover:border-emerald/40'
                    )}
                  >
                    <input
                      type="checkbox"
                      disabled={isSubmitting}
                      aria-invalid={errors.agree ? 'true' : undefined}
                      aria-describedby={errors.agree ? 'register-agree-error' : undefined}
                      {...register('agree')}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-emerald"
                    />
                    <span className="text-ink/85">
                      {isWelfare
                        ? 'I confirm the information above is accurate. Our organization will inspect every donation before use and follow safe food handling rules. I understand an admin must verify the organization before it can request food.'
                        : isVolunteer
                          ? 'I will handle food carefully, follow the pickup instructions, and understand that an admin must approve my volunteer account before organizations can assign me tasks.'
                          : 'I will provide accurate food details, follow food safety rules, and understand that FoodBridge does not certify food as safe. Receiving organizations inspect every donation.'}
                    </span>
                  </label>
                  {errors.agree ? (
                    <p id="register-agree-error" className="field-error" role="alert">
                      {errors.agree.message}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => goToStep(step - 1)}
                  className="h-[52px] rounded-2xl sm:w-auto"
                >
                  <Icon icon={faArrowLeft} className="h-4 w-4" />
                  Back
                </Button>
              ) : null}
              {step < 4 ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={step === 1 && !type}
                  onClick={handleContinue}
                  className="h-[52px] flex-1 rounded-2xl bg-gradient-to-r from-forest to-emerald text-[15px] font-bold shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]"
                >
                  {step === 1 ? 'Continue' : 'Continue'}
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="h-[52px] flex-1 rounded-2xl bg-gradient-to-r from-forest to-emerald text-[15px] font-bold shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]"
                >
                  {!isSubmitting ? <Icon icon={isWelfare ? faBuilding : isVolunteer ? faTruckFast : faUserPlus} className="h-4 w-4" /> : null}
                  {isSubmitting
                    ? 'Creating your account…'
                    : isWelfare
                      ? 'Submit organization application'
                      : isVolunteer
                        ? 'Create volunteer account'
                        : 'Create donor account'}
                </Button>
              )}
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted">
              <Icon icon={faCircleCheck} className="h-3.5 w-3.5 text-emerald" />
              Step {step} of 4
              {isWelfare && step === 4 ? ' · Verification starts after you submit' : isVolunteer && step === 4 ? ' · Approval starts after you submit' : ''}
            </p>
          </div>
        </AuthCard>
      </form>

      <p data-auth-animate className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
}
