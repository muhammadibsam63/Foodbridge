'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ImagePlus,
  Info,
  Loader2,
  MapPin,
  Package,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AREA_NAMES,
  CATEGORIES,
  CATEGORY_VALUES,
  STORAGE_CONDITIONS,
  STORAGE_VALUES,
  UNITS,
  UNIT_VALUES,
  categoryImage,
  categoryLabel,
  SAFETY_DISCLAIMER,
} from '@/lib/constants';
import { checkDonationTiming } from '@/lib/foodSafety';
import { apiFetch } from '@/utils/api';
import { karachiInputToISO, formatShortDateTime, formatDateTime } from '@/utils/format';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';

const oneOf = (values, message) => z.string().refine((v) => values.includes(v), { message });

const baseFields = {
  title: z.string().trim().min(4, 'Give the donation a clear title (at least 4 characters).').max(90, 'Title is too long.'),
  category: oneOf(CATEGORY_VALUES, 'Choose a food category.'),
  description: z.string().trim().min(15, 'Add a description of at least 15 characters.').max(1500, 'Description is too long.'),
  descriptionAiGenerated: z.boolean().optional(),
  quantity: z.coerce.number({ invalid_type_error: 'Enter a valid quantity.' }).positive('Quantity must be more than zero.').max(100000, 'Quantity is too large.'),
  quantityUnit: oneOf(UNIT_VALUES, 'Choose a quantity unit.'),
  preparationAt: z.string().min(1, 'Enter the preparation date and time.'),
  pickupWindowStart: z.string().min(1, 'Enter when pickup can start.'),
  pickupWindowEnd: z.string().min(1, 'Enter when pickup must end.'),
  storageConditions: oneOf(STORAGE_VALUES, 'Choose how the food is stored.'),
  imageUrl: z.string().max(600, 'Image URL is too long.').optional(),
  pickupArea: oneOf(AREA_NAMES, 'Choose the pickup area in Karachi.'),
  pickupAddress: z.string().trim().min(8, 'Enter the full pickup address. It stays private until you accept a request.').max(240, 'Address is too long.'),
  specialInstructions: z.string().trim().max(500, 'Instructions are too long.').optional(),
  safetyAcknowledged: z.literal(true, { errorMap: () => ({ message: 'Confirm that the food details are accurate and the food is safe to donate.' }) }),
};

const draftSchema = z.object(baseFields);

function makePublishSchema() {
  return z.object(baseFields).superRefine((data, ctx) => {
    const timing = checkDonationTiming({
      category: data.category,
      storageConditions: data.storageConditions,
      preparationAt: karachiInputToISO(data.preparationAt),
      pickupWindowStart: karachiInputToISO(data.pickupWindowStart),
      pickupWindowEnd: karachiInputToISO(data.pickupWindowEnd),
    });
    for (const [field, message] of Object.entries(timing.errors)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
    }
  });
}

function roundToQuarter(date) {
  const d = new Date(date);
  d.setSeconds(0, 0);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15);
  return d;
}

function localInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  // Format in Pakistan time so the value means the same thing on any device.
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Karachi' }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

function defaultsForNew(defaultArea) {
  const now = new Date();
  const start = roundToQuarter(new Date(now.getTime() + 30 * 60 * 1000));
  const end = new Date(start.getTime() + 4 * 3600 * 1000);
  return {
    title: '',
    category: '',
    description: '',
    descriptionAiGenerated: false,
    quantity: '',
    quantityUnit: 'servings',
    preparationAt: localInput(now),
    pickupWindowStart: localInput(start),
    pickupWindowEnd: localInput(end),
    storageConditions: 'ambient',
    imageUrl: '',
    pickupArea: defaultArea || '',
    pickupAddress: '',
    specialInstructions: '',
    safetyAcknowledged: false,
  };
}

const LEVEL_META = {
  ok: { label: 'No concerns from the details given', tone: 'green', icon: CheckCircle2 },
  caution: { label: 'Needs attention', tone: 'amber', icon: AlertTriangle },
  high_risk: { label: 'High risk — fix before publishing', tone: 'red', icon: ShieldAlert },
};

export default function DonationForm({ initial = null, defaultArea = '' }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(initial?._id);
  const publishSchema = useMemo(() => makePublishSchema(), []);
  const modeRef = useRef('publish');
  const [busy, setBusy] = useState('');
  const [formError, setFormError] = useState('');
  const [aiBusy, setAiBusy] = useState('');
  const [safety, setSafety] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const fileRef = useRef(null);

  const values = isEdit
    ? {
        ...defaultsForNew(initial.pickupArea),
        ...initial,
        quantity: initial.quantity,
        safetyAcknowledged: false,
      }
    : defaultsForNew(defaultArea);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: (formValues, context, options) => zodResolver(modeRef.current === 'draft' ? draftSchema : publishSchema)(formValues, context, options),
    defaultValues: values,
  });

  const category = watch('category');
  const imageUrl = watch('imageUrl');
  const description = watch('description');
  const aiGenerated = watch('descriptionAiGenerated');
  const pickupArea = watch('pickupArea');
  const pickupWindowEnd = watch('pickupWindowEnd');
  const quantity = watch('quantity');
  const quantityUnit = watch('quantityUnit');

  function buildIsoPayload(formValues) {
    return {
      title: formValues.title,
      category: formValues.category,
      description: formValues.description,
      descriptionAiGenerated: !!formValues.descriptionAiGenerated,
      quantity: Number(formValues.quantity),
      quantityUnit: formValues.quantityUnit,
      preparationAt: karachiInputToISO(formValues.preparationAt),
      pickupWindowStart: karachiInputToISO(formValues.pickupWindowStart),
      pickupWindowEnd: karachiInputToISO(formValues.pickupWindowEnd),
      storageConditions: formValues.storageConditions,
      imageUrl: formValues.imageUrl || '',
      pickupArea: formValues.pickupArea,
      pickupAddress: formValues.pickupAddress,
      specialInstructions: formValues.specialInstructions || '',
      safetyAcknowledged: !!formValues.safetyAcknowledged,
    };
  }

  async function onSubmit(formValues, mode) {
    setFormError('');
    setBusy(mode);
    try {
      const payload = { ...buildIsoPayload(formValues), action: mode };
      const data = isEdit
        ? await apiFetch(`/api/donations/${initial._id}`, { method: 'PATCH', body: payload })
        : await apiFetch('/api/donations', { method: 'POST', body: payload });
      toast.success(mode === 'draft' ? 'Draft saved' : isEdit ? 'Donation updated' : 'Donation published', data.message);
      router.push(`/donor/donations/${data.donation._id}`);
      router.refresh();
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([field, message]) => {
          if (field in baseFields) setError(field, { type: 'server', message });
        });
      }
      setFormError(err.message);
      toast.error('Could not save the donation', err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBusy('');
    }
  }

  function submit(mode) {
    modeRef.current = mode;
    handleSubmit((formValues) => onSubmit(formValues, mode))();
  }

  async function generateDescription() {
    const v = watch();
    setAiBusy('describe');
    try {
      const data = await apiFetch('/api/ai/describe', {
        method: 'POST',
        body: {
          title: v.title,
          category: v.category,
          quantity: Number(v.quantity) > 0 ? Number(v.quantity) : undefined,
          quantityUnit: v.quantityUnit,
          preparationAt: v.preparationAt ? karachiInputToISO(v.preparationAt) : '',
          pickupWindowStart: v.pickupWindowStart ? karachiInputToISO(v.pickupWindowStart) : '',
          pickupWindowEnd: v.pickupWindowEnd ? karachiInputToISO(v.pickupWindowEnd) : '',
          storageConditions: v.storageConditions,
          pickupArea: v.pickupArea,
          specialInstructions: v.specialInstructions || '',
        },
      });
      setValue('description', data.description, { shouldValidate: true, shouldDirty: true });
      setValue('descriptionAiGenerated', true);
      toast.success('Description drafted', 'Review and edit it before you publish.');
    } catch (err) {
      toast.error('AI description is not available', err.message);
    } finally {
      setAiBusy('');
    }
  }

  async function runSafetyCheck() {
    const v = watch();
    setAiBusy('safety');
    try {
      const data = await apiFetch('/api/ai/safety', {
        method: 'POST',
        body: {
          title: v.title || '',
          category: v.category,
          storageConditions: v.storageConditions,
          preparationAt: v.preparationAt ? karachiInputToISO(v.preparationAt) : '',
          pickupWindowStart: v.pickupWindowStart ? karachiInputToISO(v.pickupWindowStart) : '',
          pickupWindowEnd: v.pickupWindowEnd ? karachiInputToISO(v.pickupWindowEnd) : '',
          quantity: Number(v.quantity) > 0 ? Number(v.quantity) : undefined,
          quantityUnit: v.quantityUnit,
          specialInstructions: v.specialInstructions || '',
        },
      });
      setSafety(data);
    } catch (err) {
      toast.error('Safety guidance is not available', err.message);
    } finally {
      setAiBusy('');
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadNote('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Unsupported file', 'Only JPEG, PNG or WebP images are allowed.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large', 'The maximum size is 5 MB.');
      event.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const data = await apiFetch('/api/uploads', { method: 'POST', body: form });
      setValue('imageUrl', data.url, { shouldDirty: true });
      setUploadNote(data.provider === 'cloudinary' ? 'Image uploaded to Cloudinary.' : 'Image uploaded to this server.');
    } catch (err) {
      toast.error('Upload failed', err.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  const previewSrc = imageUrl || (category ? categoryImage(category) : '/images/produce.jpg');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit('publish');
      }}
      className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start"
      noValidate
    >
      <div className="space-y-6">
        {formError ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#F7CCCC] bg-[#FDECEC] px-4 py-3.5 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        ) : null}

        {/* Food details */}
        <section className="card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
              <Package className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Food details</h2>
              <p className="text-xs text-muted">Tell organizations what the food is and how much is available.</p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="don-title" className="field-label">Food title</label>
              <input id="don-title" maxLength={90} placeholder="e.g. Chicken biryani with raita — 40 servings" {...register('title')} className={`field-input ${errors.title ? 'field-input-error' : ''}`} />
              {errors.title ? <p className="field-error">{errors.title.message}</p> : null}
            </div>

            <div>
              <p className="field-label">Food category</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Food category">
                {CATEGORIES.map((c) => {
                  const active = category === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setValue('category', c.value, { shouldValidate: true, shouldDirty: true })}
                      className={`rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition ${active ? 'border-emerald bg-mint/70 text-forest shadow-soft' : 'border-line bg-white text-ink hover:border-emerald/40 hover:bg-canvas'}`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
              {errors.category ? <p className="field-error">{errors.category.message}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="don-quantity" className="field-label">Quantity</label>
                <input id="don-quantity" type="number" step="any" min="0.5" inputMode="decimal" placeholder="e.g. 40" {...register('quantity', { valueAsNumber: true })} className={`field-input num ${errors.quantity ? 'field-input-error' : ''}`} />
                {errors.quantity ? <p className="field-error">{errors.quantity.message}</p> : null}
              </div>
              <div>
                <label htmlFor="don-unit" className="field-label">Quantity unit</label>
                <select id="don-unit" {...register('quantityUnit')} className="field-input">
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>{u.label}</option>
                  ))}
                </select>
                {errors.quantityUnit ? <p className="field-error">{errors.quantityUnit.message}</p> : null}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="don-description" className="field-label mb-0">Food description</label>
                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={aiBusy === 'describe'}
                  className="btn h-8 bg-mint px-3 text-xs font-semibold text-forest hover:bg-emerald-100 disabled:opacity-60"
                >
                  {aiBusy === 'describe' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                  Generate with AI
                </button>
              </div>
              <textarea
                id="don-description"
                rows={5}
                maxLength={1500}
                placeholder="Describe the food, ingredients, packaging and anything a receiving organization should know…"
                {...register('description', {
                  onChange: (e) => {
                    // Once the donor edits an AI draft, it is no longer stored as untouched AI text.
                    if (aiGenerated) setValue('descriptionAiGenerated', false);
                  },
                })}
                className={`field-input resize-y ${errors.description ? 'field-input-error' : ''}`}
              />
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                {errors.description ? <p className="field-error mt-0">{errors.description.message}</p> : <span className="field-hint mt-0">AI drafts are filled into this box for you to review and edit.</span>}
                {aiGenerated ? (
                  <Badge tone="mint">
                    <Bot className="h-3 w-3" aria-hidden="true" /> AI draft — reviewed by you
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* Timing & storage */}
        <section className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                <ShieldAlert className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Timing &amp; storage</h2>
                <p className="text-xs text-muted">Pickup times are in Pakistan Standard Time (Karachi).</p>
              </div>
            </div>
            <button
              type="button"
              onClick={runSafetyCheck}
              disabled={aiBusy === 'safety' || !category}
              className="btn h-9 border border-line bg-white px-3.5 text-xs font-semibold text-ink hover:border-emerald/40 hover:text-forest disabled:opacity-50"
              title={!category ? 'Choose a category first' : undefined}
            >
              {aiBusy === 'safety' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Bot className="h-3.5 w-3.5" aria-hidden="true" />}
              AI food safety guidance
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="don-prep" className="field-label">Prepared on</label>
              <input id="don-prep" type="datetime-local" {...register('preparationAt')} className={`field-input ${errors.preparationAt ? 'field-input-error' : ''}`} />
              {errors.preparationAt ? <p className="field-error">{errors.preparationAt.message}</p> : null}
            </div>
            <div>
              <label htmlFor="don-start" className="field-label">Pickup opens</label>
              <input id="don-start" type="datetime-local" {...register('pickupWindowStart')} className={`field-input ${errors.pickupWindowStart ? 'field-input-error' : ''}`} />
              {errors.pickupWindowStart ? <p className="field-error">{errors.pickupWindowStart.message}</p> : null}
            </div>
            <div>
              <label htmlFor="don-end" className="field-label">Pickup closes</label>
              <input id="don-end" type="datetime-local" {...register('pickupWindowEnd')} className={`field-input ${errors.pickupWindowEnd ? 'field-input-error' : ''}`} />
              {errors.pickupWindowEnd ? <p className="field-error">{errors.pickupWindowEnd.message}</p> : null}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="don-storage" className="field-label">Storage condition</label>
            <select id="don-storage" {...register('storageConditions')} className={`field-input ${errors.storageConditions ? 'field-input-error' : ''}`}>
              {STORAGE_CONDITIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            {errors.storageConditions ? <p className="field-error">{errors.storageConditions.message}</p> : null}
            <p className="field-hint">
              FoodBridge blocks listings that would be older than the safe window for the selected storage. For example,
              cooked meals held at room temperature must be collected within 6 hours of preparation.
            </p>
          </div>

          {safety ? (
            <div className="mt-5 rounded-2xl border border-line bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold text-ink">
                  {(() => {
                    const meta = LEVEL_META[safety.level] || LEVEL_META.caution;
                    const Icon = meta.icon;
                    return (
                      <>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        Food safety guidance
                      </>
                    );
                  })()}
                </p>
                <Badge tone={(LEVEL_META[safety.level] || LEVEL_META.caution).tone}>{(LEVEL_META[safety.level] || LEVEL_META.caution).label}</Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{safety.summary}</p>
              {safety.flags?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {safety.flags.map((flag) => (
                    <li key={flag} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#8A5A00]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {flag}
                    </li>
                  ))}
                </ul>
              ) : null}
              {safety.guidance?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {safety.guidance.map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink/80">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" aria-hidden="true" />
                      {tip}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-3 border-t border-line pt-2.5 text-[11px] leading-relaxed text-muted">{safety.disclaimer || SAFETY_DISCLAIMER}</p>
            </div>
          ) : null}
        </section>

        {/* Pickup details */}
        <section className="card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
              <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Pickup details</h2>
              <p className="text-xs text-muted">The area is shown publicly. The full address is shared only after you accept a request.</p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="don-area" className="field-label">Pickup area</label>
                <select id="don-area" {...register('pickupArea')} className={`field-input ${errors.pickupArea ? 'field-input-error' : ''}`}>
                  <option value="" disabled>Select area</option>
                  {AREA_NAMES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                {errors.pickupArea ? <p className="field-error">{errors.pickupArea.message}</p> : null}
              </div>
              <div>
                <label htmlFor="don-address" className="field-label">Full pickup address <span className="font-normal text-muted">(private)</span></label>
                <input id="don-address" autoComplete="street-address" placeholder="Building, street, landmark" {...register('pickupAddress')} className={`field-input ${errors.pickupAddress ? 'field-input-error' : ''}`} />
                {errors.pickupAddress ? <p className="field-error">{errors.pickupAddress.message}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="don-instructions" className="field-label">Special instructions <span className="font-normal text-muted">(optional)</span></label>
              <textarea id="don-instructions" rows={3} maxLength={500} placeholder="e.g. Ask for the kitchen manager at the back gate. Bring your own containers." {...register('specialInstructions')} className={`field-input resize-y ${errors.specialInstructions ? 'field-input-error' : ''}`} />
              {errors.specialInstructions ? <p className="field-error">{errors.specialInstructions.message}</p> : null}
            </div>
          </div>
        </section>
      </div>

      {/* Side column: image + summary + publish */}
      <div className="space-y-6 xl:sticky xl:top-24">
        <section className="card overflow-hidden">
          <div className="relative aspect-[16/10] bg-emerald-50">
            <img src={previewSrc} alt="Food donation preview" className="h-full w-full object-cover" />
            {uploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                <Loader2 className="h-6 w-6 animate-spin text-emerald" aria-hidden="true" />
              </div>
            ) : null}
            <div className="absolute left-3 top-3">
              <Badge tone="dark" className="bg-forest/90 backdrop-blur">{category ? categoryLabel(category) : 'Food photo'}</Badge>
            </div>
          </div>
          <div className="space-y-3 p-5">
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} loading={uploading}>
                {!uploading ? <ImagePlus className="h-4 w-4" aria-hidden="true" /> : null}
                Upload photo
              </Button>
              {imageUrl ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => { setValue('imageUrl', '', { shouldDirty: true }); setUploadNote(''); }} className="text-danger hover:bg-[#FDECEC]">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              ) : null}
            </div>
            <div>
              <label htmlFor="don-image-url" className="field-label text-[13px]">Or paste an image URL</label>
              <input id="don-image-url" type="url" placeholder="https://…" value={imageUrl?.startsWith('/') ? '' : imageUrl || ''} onChange={(e) => setValue('imageUrl', e.target.value, { shouldDirty: true })} className="field-input" />
              {errors.imageUrl ? <p className="field-error">{errors.imageUrl.message}</p> : null}
            </div>
            <p className="field-hint mt-0">JPEG, PNG or WebP up to 5 MB. {uploadNote || 'If you do not upload a photo, a category image is shown.'}</p>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Listing summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Quantity</dt>
              <dd className="num font-semibold text-ink">{Number(quantity) > 0 ? `${quantity} ${quantityUnit}` : 'Not set'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Pickup area</dt>
              <dd className="font-semibold text-ink">{pickupArea || 'Not set'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Pickup closes</dt>
              <dd className="font-semibold text-ink">{pickupWindowEnd ? formatShortDateTime(karachiInputToISO(pickupWindowEnd)) : 'Not set'}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Description length</dt>
              <dd className="num font-semibold text-ink">{(description || '').trim().length} / 1500</dd>
            </div>
          </dl>

          <label className={`mt-5 flex items-start gap-3 rounded-xl border p-3.5 text-[13px] leading-relaxed ${errors.safetyAcknowledged ? 'border-danger/50 bg-[#FDECEC]' : 'border-line bg-canvas'}`}>
            <input type="checkbox" {...register('safetyAcknowledged')} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald" />
            <span className="text-ink/85">
              I confirm the details are accurate, the food is safe to donate, and I understand FoodBridge does not
              certify food as safe. Receiving organizations inspect it at handover.
            </span>
          </label>
          {errors.safetyAcknowledged ? <p className="field-error">{errors.safetyAcknowledged.message}</p> : null}

          <div className="mt-5 space-y-2.5">
            <Button type="button" onClick={() => submit('publish')} loading={busy === 'publish'} disabled={!!busy} className="w-full" size="lg">
              {busy !== 'publish' ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
              {isEdit ? 'Save and publish' : 'Publish donation'}
            </Button>
            <Button type="button" variant="outline" onClick={() => submit('draft')} loading={busy === 'draft'} disabled={!!busy} className="w-full">
              {busy !== 'draft' ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
              Save as draft
            </Button>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Published donations are visible to verified welfare organizations immediately. Drafts stay private.
          </p>
        </section>
      </div>
    </form>
  );
}
