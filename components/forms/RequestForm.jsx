'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Send } from 'lucide-react';
import { requestCreateSchema } from '@/lib/validation';
import { VEHICLE_TYPES, unitLabel } from '@/lib/constants';
import { apiFetch } from '@/utils/api';
import { useToast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';

export default function RequestForm({ donationId, maxQuantity, unit, defaults = {} }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(requestCreateSchema),
    defaultValues: {
      requestedQuantity: maxQuantity,
      pickupContactName: defaults.pickupContactName || '',
      pickupContactPhone: defaults.pickupContactPhone || '',
      vehicleType: '',
      collectionNotes: '',
    },
  });

  async function onSubmit(values) {
    setFormError('');
    try {
      await apiFetch(`/api/donations/${donationId}/requests`, { method: 'POST', body: values });
      toast.success('Request sent', 'The donor will review your request. You will get a notification when they respond.');
      router.push('/welfare/requests');
      router.refresh();
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (field === 'requestedQuantity' || field === 'pickupContactName' || field === 'pickupContactPhone' || field === 'vehicleType' || field === 'collectionNotes') {
            setError(field, { type: 'server', message });
          }
        });
      }
      setFormError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="requestedQuantity" className="field-label">
            Quantity you can collect <span className="font-normal text-muted">({unitLabel(unit)})</span>
          </label>
          <input
            id="requestedQuantity"
            type="number"
            step="any"
            min="0.5"
            max={maxQuantity}
            {...register('requestedQuantity', { valueAsNumber: true })}
            className={`field-input num ${errors.requestedQuantity ? 'field-input-error' : ''}`}
            aria-invalid={!!errors.requestedQuantity}
          />
          <p className="field-hint">Available: {maxQuantity} {unitLabel(unit)}</p>
          {errors.requestedQuantity ? <p className="field-error">{errors.requestedQuantity.message}</p> : null}
        </div>
        <div>
          <label htmlFor="vehicleType" className="field-label">
            Transport
          </label>
          <select id="vehicleType" {...register('vehicleType')} className="field-input">
            <option value="">Select transport (optional)</option>
            {VEHICLE_TYPES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pickupContactName" className="field-label">
            Contact person at pickup
          </label>
          <input
            id="pickupContactName"
            {...register('pickupContactName')}
            className={`field-input ${errors.pickupContactName ? 'field-input-error' : ''}`}
            placeholder="Name of the person collecting"
            autoComplete="name"
          />
          {errors.pickupContactName ? <p className="field-error">{errors.pickupContactName.message}</p> : null}
        </div>
        <div>
          <label htmlFor="pickupContactPhone" className="field-label">
            Contact phone
          </label>
          <input
            id="pickupContactPhone"
            {...register('pickupContactPhone')}
            className={`field-input ${errors.pickupContactPhone ? 'field-input-error' : ''}`}
            placeholder="0300 1234567"
            inputMode="tel"
            autoComplete="tel"
          />
          {errors.pickupContactPhone ? <p className="field-error">{errors.pickupContactPhone.message}</p> : null}
        </div>
      </div>
      <div>
        <label htmlFor="collectionNotes" className="field-label">
          Collection plan <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="collectionNotes"
          rows={3}
          maxLength={500}
          {...register('collectionNotes')}
          className={`field-input resize-none ${errors.collectionNotes ? 'field-input-error' : ''}`}
          placeholder="When you plan to arrive, how you will keep the food at the right temperature, who you serve…"
        />
        {errors.collectionNotes ? <p className="field-error">{errors.collectionNotes.message}</p> : null}
      </div>

      {formError ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      ) : null}

      <Button type="submit" loading={isSubmitting} className="w-full">
        {!isSubmitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
        Send request to donor
      </Button>
      <p className="text-center text-xs leading-relaxed text-muted">
        Requests are free and do not guarantee acceptance. The donor reviews each request.
      </p>
    </form>
  );
}
