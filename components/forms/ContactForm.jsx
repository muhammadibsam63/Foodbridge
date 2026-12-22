'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { contactSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export default function ContactForm() {
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { name: '', email: '', subject: '', message: '' } });

  async function onSubmit(values) {
    setFormError('');
    try {
      const data = await apiFetch('/api/contact', { method: 'POST', body: values });
      setSent(true);
      reset();
      toast.success('Message sent', data.message);
    } catch (err) {
      if (err.fields) Object.entries(err.fields).forEach(([field, message]) => setError(field, { type: 'server', message }));
      setFormError(err.message);
    }
  }

  if (sent) {
    return (
      <div className="card flex flex-col items-center p-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-lg font-bold">Message received</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Thank you for contacting FoodBridge. Our team replies within one working day.
        </p>
        <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6 sm:p-7" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Your name
          </label>
          <input id="contact-name" {...register('name')} className={`field-input ${errors.name ? 'field-input-error' : ''}`} placeholder="Full name" autoComplete="name" />
          {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">
            Email address
          </label>
          <input id="contact-email" type="email" {...register('email')} className={`field-input ${errors.email ? 'field-input-error' : ''}`} placeholder="you@example.com" autoComplete="email" />
          {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
        </div>
      </div>
      <div>
        <label htmlFor="contact-subject" className="field-label">
          Subject
        </label>
        <input id="contact-subject" {...register('subject')} className={`field-input ${errors.subject ? 'field-input-error' : ''}`} placeholder="How can we help?" />
        {errors.subject ? <p className="field-error">{errors.subject.message}</p> : null}
      </div>
      <div>
        <label htmlFor="contact-message" className="field-label">
          Message
        </label>
        <textarea id="contact-message" rows={5} maxLength={2000} {...register('message')} className={`field-input resize-y ${errors.message ? 'field-input-error' : ''}`} placeholder="Tell us what you need help with…" />
        {errors.message ? <p className="field-error">{errors.message.message}</p> : null}
      </div>
      {formError ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      ) : null}
      <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto">
        {!isSubmitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
        Send message
      </Button>
    </form>
  );
}
