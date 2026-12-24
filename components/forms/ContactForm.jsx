'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faCircleCheck,
  faCircleExclamation,
  faEnvelope,
  faPaperPlane,
  faRotateLeft,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { contactSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/utils/cn';

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error flex items-center gap-1.5" role="alert">
      <Icon icon={faCircleExclamation} className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}

export default function ContactForm() {
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { name: '', email: '', subject: '', message: '' } });
  const messageLength = (watch('message') || '').length;

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/contact', { method: 'POST', body: values });
      setSent(true);
      reset();
      toast.success('Message sent', data.message);
    } catch (err) {
      if (err.fields) Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      setFormError(err.message || 'Your message could not be sent. Please check the form and try again.');
    }
  }

  if (sent) {
    return (
      <div className="card relative overflow-hidden p-8 text-center sm:p-10" role="status">
        <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-mint blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col items-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-mint text-softemerald shadow-soft">
            <Icon icon={faCircleCheck} className="h-8 w-8" />
          </span>
          <h3 className="mt-5 font-display text-2xl font-extrabold text-ink">Message received</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Thank you for contacting FoodBridge. Our team replies within one working day.
          </p>
          <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
            <Icon icon={faRotateLeft} className="h-4 w-4" />
            Send another message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card relative overflow-hidden p-6 shadow-lift sm:p-8" noValidate>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep" aria-hidden="true" />
      <div className="flex items-start gap-3.5">
        <span className="icon-tile h-12 w-12">
          <Icon icon={faEnvelope} className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink">Send us a message</h2>
          <p className="mt-0.5 text-sm text-muted">We reply within one working day.</p>
        </div>
      </div>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Your name
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon icon={faUser} className="h-4 w-4" />
            </span>
            <input
              id="contact-name"
              {...register('name')}
              className={cn('field-input h-12 rounded-2xl pl-10', errors.name && 'field-input-error')}
              placeholder="Full name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
            />
          </div>
          <FieldError id="contact-name-error" message={errors.name?.message} />
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">
            Email address
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon icon={faEnvelope} className="h-4 w-4" />
            </span>
            <input
              id="contact-email"
              type="email"
              {...register('email')}
              className={cn('field-input h-12 rounded-2xl pl-10', errors.email && 'field-input-error')}
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
            />
          </div>
          <FieldError id="contact-email-error" message={errors.email?.message} />
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="contact-subject" className="field-label">
          Subject
        </label>
        <input
          id="contact-subject"
          {...register('subject')}
          className={cn('field-input h-12 rounded-2xl', errors.subject && 'field-input-error')}
          placeholder="How can we help?"
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
        />
        <FieldError id="contact-subject-error" message={errors.subject?.message} />
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="contact-message" className="field-label">
            Message
          </label>
          <span className={cn('num text-xs', messageLength > 1900 ? 'font-semibold text-[#96690F]' : 'text-muted')}>
            {messageLength}/2000
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={5}
          maxLength={2000}
          {...register('message')}
          className={cn('field-input resize-y rounded-2xl', errors.message && 'field-input-error')}
          placeholder="Tell us what you need help with…"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
        />
        <FieldError id="contact-message-error" message={errors.message?.message} />
      </div>

      {formError ? (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3.5 text-sm leading-relaxed text-[#B23A2E]" role="alert">
          <Icon icon={faCircleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong className="font-bold">Message not sent.</strong> {formError}
          </p>
        </div>
      ) : null}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" loading={isSubmitting} size="lg" className="w-full shadow-lift sm:w-auto">
          {!isSubmitting ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
          {isSubmitting ? 'Sending…' : 'Send message'}
        </Button>
        <p className="text-xs leading-relaxed text-muted">
          For urgent pickup issues, include the donation title and area so we can find it quickly.
        </p>
      </div>
    </form>
  );
}
