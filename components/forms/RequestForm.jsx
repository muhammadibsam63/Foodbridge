'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { faCircleInfo, faPaperPlane, faPhone, faUser } from '@fortawesome/free-solid-svg-icons';
import { requestCreateSchema } from '@/lib/validation';
import { VEHICLE_TYPES, unitLabel } from '@/lib/constants';
import { apiFetch } from '@/utils/api';
import { formatQuantity } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/primitives';
import { FormAlert } from '@/components/dashboard/blocks';

const SERVER_FIELDS = ['requestedQuantity', 'pickupContactName', 'pickupContactPhone', 'vehicleType', 'collectionNotes'];

export default function RequestForm({ donationId, maxQuantity, unit, defaults = {} }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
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

  const quantity = Number(watch('requestedQuantity')) || 0;
  const pct = maxQuantity > 0 ? Math.min(100, Math.round((quantity / maxQuantity) * 100)) : 0;

  function setQuantity(value) {
    const clean = Math.max(0, Math.min(maxQuantity, Math.round(value * 2) / 2));
    setValue('requestedQuantity', clean, { shouldValidate: true, shouldDirty: true });
  }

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
          if (SERVER_FIELDS.includes(field)) setError(field, { type: 'server', message });
        });
      }
      setFormError(err.message);
      toast.error('Could not send request', err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="rounded-2xl border border-line bg-soft/60 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <label htmlFor="requestedQuantity" className="field-label mb-0">
              Quantity you can collect <span className="font-normal text-muted">({unitLabel(unit)})</span>
            </label>
            <p className="mt-1 text-xs text-muted">
              Available: <span className="num font-semibold text-ink">{formatQuantity(maxQuantity, unitLabel(unit))}</span>
            </p>
          </div>
          <div className="w-32">
            <input
              id="requestedQuantity"
              type="number"
              step="any"
              min="0.5"
              max={maxQuantity}
              {...register('requestedQuantity', { valueAsNumber: true })}
              className={cn('field-input num text-center font-display text-lg font-extrabold', errors.requestedQuantity && 'field-input-error')}
              aria-invalid={!!errors.requestedQuantity}
            />
          </div>
        </div>
        <input
          type="range"
          min="0.5"
          max={maxQuantity}
          step="0.5"
          value={Math.min(Math.max(quantity, 0.5), maxQuantity)}
          onChange={(e) => setQuantity(Number(e.target.value))}
          aria-label="Quantity slider"
          className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-emerald-100 accent-emerald"
          style={{ background: `linear-gradient(to right, #477A60 ${pct}%, #26362B ${pct}%)` }}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {[25, 50, 75, 100].map((share) => {
            const value = Math.max(0.5, Math.round(((maxQuantity * share) / 100) * 2) / 2);
            const active = quantity === value;
            return (
              <button
                key={share}
                type="button"
                onClick={() => setQuantity(value)}
                aria-pressed={active}
                className={cn(
                  'min-h-10 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95',
                  active ? 'border-forest bg-forest text-white shadow-soft' : 'border-line bg-graphite text-ink hover:border-emerald/50 hover:text-softemerald'
                )}
              >
                {share === 100 ? 'All of it' : `${share}%`}
              </button>
            );
          })}
          <span className="num ml-auto text-xs font-semibold text-softemerald">
            {quantity > 0 ? `${formatQuantity(quantity, unitLabel(unit))} · ${pct}%` : 'Set a quantity'}
          </span>
        </div>
        {errors.requestedQuantity ? <p className="field-error">{errors.requestedQuantity.message}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="pickupContactName"
          label="Contact person at pickup"
          icon={faUser}
          placeholder="Name of the person collecting"
          autoComplete="name"
          error={errors.pickupContactName?.message}
          {...register('pickupContactName')}
        />
        <Input
          id="pickupContactPhone"
          label="Contact phone"
          icon={faPhone}
          placeholder="0300 1234567"
          inputMode="tel"
          autoComplete="tel"
          error={errors.pickupContactPhone?.message}
          {...register('pickupContactPhone')}
        />
      </div>

      <Select id="vehicleType" label="Transport" error={errors.vehicleType?.message} {...register('vehicleType')}>
        <option value="">Select transport (optional)</option>
        {VEHICLE_TYPES.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </Select>

      <Textarea
        id="collectionNotes"
        label="Collection plan (optional)"
        rows={3}
        maxLength={500}
        placeholder="When you plan to arrive, how you will keep the food at the right temperature, who you serve…"
        className="resize-none"
        error={errors.collectionNotes?.message}
        hint="A clear plan helps the donor choose your organization."
        {...register('collectionNotes')}
      />

      <FormAlert message={formError} />

      <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
        {!isSubmitting ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
        {isSubmitting ? 'Sending request…' : 'Send request to donor'}
      </Button>
      <p className="flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted">
        <Icon icon={faCircleInfo} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Requests are free and do not guarantee acceptance. The donor reviews each request.
      </p>
    </form>
  );
}
