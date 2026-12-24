'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  faAppleWhole,
  faBottleWater,
  faBowlFood,
  faBoxOpen,
  faBreadSlice,
  faCalendarCheck,
  faCheck,
  faCircleCheck,
  faCircleInfo,
  faCloudArrowUp,
  faFloppyDisk,
  faGlassWater,
  faImage,
  faLeaf,
  faLocationDot,
  faPaperPlane,
  faRobot,
  faShieldHalved,
  faTemperatureHalf,
  faTrashCan,
  faTriangleExclamation,
  faUtensils,
  faWandMagicSparkles,
  faWheatAwn,
} from '@fortawesome/free-solid-svg-icons';
import {
  AREA_NAMES,
  CATEGORIES,
  CATEGORY_VALUES,
  STORAGE_CONDITIONS,
  STORAGE_MAP,
  STORAGE_VALUES,
  UNITS,
  UNIT_VALUES,
  categoryImage,
  categoryLabel,
  SAFETY_DISCLAIMER,
  unitLabel,
} from '@/lib/constants';
import { checkDonationTiming } from '@/lib/foodSafety';
import { apiFetch } from '@/utils/api';
import { karachiInputToISO, formatShortDateTime, formatQuantity, timeUntil } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import { Input, Select, Spinner, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { FormAlert } from '@/components/dashboard/blocks';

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
  // Optional food-safety detail (FoodBridge 2.0). Sent only when filled, so
  // older API schemas that do not know these fields simply ignore them.
  allergens: z.string().trim().max(300, 'Allergen list is too long.').optional(),
  packagingType: z.string().trim().max(80, 'Packaging description is too long.').optional(),
  handlingInstructions: z.string().trim().max(500, 'Handling instructions are too long.').optional(),
  qualityNotes: z.string().trim().max(500, 'Quality notes are too long.').optional(),
  safetyAcknowledged: z.literal(true, { errorMap: () => ({ message: 'Confirm that the food details are accurate and the food is safe to donate.' }) }),
};

const draftSchema = z.object(baseFields);

const ALLERGEN_ALIASES = {
  peanut: 'peanuts', peanuts: 'peanuts', tree_nut: 'tree_nuts', 'tree nuts': 'tree_nuts', nuts: 'tree_nuts',
  milk: 'milk', dairy: 'milk', egg: 'eggs', eggs: 'eggs', wheat: 'wheat_gluten', gluten: 'wheat_gluten',
  wheat_gluten: 'wheat_gluten', soy: 'soy', soya: 'soy', fish: 'fish', shellfish: 'shellfish',
  sesame: 'sesame', mustard: 'mustard', none: 'none_declared', none_declared: 'none_declared', unknown: 'unknown',
};
function mapAllergens(text) {
  const out = [];
  for (const raw of String(text || '').split(',')) {
    const key = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!key) continue;
    const mapped = ALLERGEN_ALIASES[key] || ALLERGEN_ALIASES[key.replace(/ /g, '_')] || 'unknown';
    if (!out.includes(mapped)) out.push(mapped);
  }
  return out.slice(0, 12);
}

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
    allergens: '',
    packagingType: '',
    handlingInstructions: '',
    qualityNotes: '',
    safetyAcknowledged: false,
  };
}

const LEVEL_META = {
  ok: { label: 'No concerns from the details given', tone: 'green', icon: faCircleCheck },
  caution: { label: 'Needs attention', tone: 'amber', icon: faTriangleExclamation },
  high_risk: { label: 'High risk — fix before publishing', tone: 'red', icon: faShieldHalved },
};

const CATEGORY_ICONS = {
  cooked_meals: faBowlFood,
  bakery: faBreadSlice,
  fresh_produce: faLeaf,
  fruits: faAppleWhole,
  dairy: faBottleWater,
  packaged_groceries: faBoxOpen,
  dry_rations: faWheatAwn,
  beverages: faGlassWater,
  other: faUtensils,
};

function FormSection({ step, icon, title, description, action, children }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-gradient-to-r from-soft/80 to-graphite px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-white shadow-soft">
            <Icon icon={icon} className="h-5 w-5" />
            <span className="num absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-fresh text-[11px] font-extrabold text-white ring-2 ring-obsidian">
              {step}
            </span>
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold leading-tight text-ink">{title}</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}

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
  const [dragging, setDragging] = useState(false);
  const [previewValues, setPreviewValues] = useState(null);
  const fileRef = useRef(null);

  // Date defaults are filled after mount (below) so server and first client
  // render match exactly — no hydration mismatch from the current time.
  const values = isEdit
    ? {
        ...defaultsForNew(initial.pickupArea),
        ...initial,
        quantity: initial.quantity,
        allergens: Array.isArray(initial.allergens) ? initial.allergens.join(', ') : initial.allergens || '',
        packagingType: initial.packaging || initial.packagingType || '',
        handlingInstructions: initial.handlingInstructions || '',
        qualityNotes: initial.qualityNotes || '',
        safetyAcknowledged: false,
      }
    : { ...defaultsForNew(defaultArea), preparationAt: '', pickupWindowStart: '', pickupWindowEnd: '' };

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

  useEffect(() => {
    if (isEdit) return;
    const d = defaultsForNew(defaultArea);
    setValue('preparationAt', d.preparationAt);
    setValue('pickupWindowStart', d.pickupWindowStart);
    setValue('pickupWindowEnd', d.pickupWindowEnd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title = watch('title');
  const category = watch('category');
  const imageUrl = watch('imageUrl');
  const description = watch('description');
  const aiGenerated = watch('descriptionAiGenerated');
  const pickupArea = watch('pickupArea');
  const pickupAddress = watch('pickupAddress');
  const pickupWindowStart = watch('pickupWindowStart');
  const pickupWindowEnd = watch('pickupWindowEnd');
  const preparationAt = watch('preparationAt');
  const storageConditions = watch('storageConditions');
  const quantity = watch('quantity');
  const quantityUnit = watch('quantityUnit');
  const safetyAcknowledged = watch('safetyAcknowledged');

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
      allergens: mapAllergens(formValues.allergens),
      packaging: formValues.packagingType?.trim() || '',
      preparedAt: karachiInputToISO(formValues.preparationAt),
      handlingInstructions: formValues.handlingInstructions?.trim() || '',
      qualityNotes: formValues.qualityNotes?.trim() || '',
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
      setPreviewValues(null);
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

  function onInvalid() {
    toast.error('Check the form', 'Some fields need attention before this can be saved.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function submitDraft() {
    modeRef.current = 'draft';
    handleSubmit((formValues) => onSubmit(formValues, 'draft'), onInvalid)();
  }

  // Publish always goes through a preview step first.
  function requestPublish() {
    modeRef.current = 'publish';
    handleSubmit((formValues) => setPreviewValues(formValues), onInvalid)();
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
      toast.success('Safety guidance ready', 'Review the guidance below before publishing.');
    } catch (err) {
      toast.error('Safety guidance is not available', err.message);
    } finally {
      setAiBusy('');
    }
  }

  async function handleFile(file) {
    if (!file) return;
    setUploadNote('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Unsupported file', 'Only JPEG, PNG or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large', 'The maximum size is 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const data = await apiFetch('/api/uploads', { method: 'POST', body: form });
      setValue('imageUrl', data.url, { shouldDirty: true });
      setUploadNote(data.provider === 'cloudinary' ? 'Image uploaded to Cloudinary.' : 'Image uploaded to this server.');
      toast.success('Photo uploaded');
    } catch (err) {
      toast.error('Upload failed', err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const previewSrc = imageUrl || (category ? categoryImage(category) : '/images/produce.jpg');
  const checklist = [
    { label: 'Clear title', done: (title || '').trim().length >= 4 },
    { label: 'Category chosen', done: Boolean(category) },
    { label: 'Quantity set', done: Number(quantity) > 0 },
    { label: 'Description written', done: (description || '').trim().length >= 15 },
    { label: 'Pickup area and address', done: Boolean(pickupArea) && (pickupAddress || '').trim().length >= 8 },
    { label: 'Safety confirmed', done: Boolean(safetyAcknowledged) },
  ];
  const readyCount = checklist.filter((item) => item.done).length;

  const listingPreview = (v) => (
    <div className="overflow-hidden rounded-2xl border border-line bg-graphite shadow-card">
      <div className="relative aspect-[16/9] bg-emerald-50">
        <img src={v.imageUrl || (v.category ? categoryImage(v.category) : '/images/produce.jpg')} alt="Food donation preview" className="h-full w-full object-cover" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge tone="dark" className="bg-forest/90 backdrop-blur">
            {v.category ? categoryLabel(v.category) : 'Food category'}
          </Badge>
          {v.pickupWindowEnd ? <Badge tone="mint">{timeUntil(karachiInputToISO(v.pickupWindowEnd))}</Badge> : null}
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display text-lg font-bold leading-snug text-ink">{v.title?.trim() || 'Your food title'}</h3>
        <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">
          {v.description?.trim() || 'Your description will appear here for welfare organizations.'}
        </p>
        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex items-center gap-2 text-ink">
            <Icon icon={faLocationDot} className="h-4 w-4 shrink-0 text-emerald" />
            {v.pickupArea ? `${v.pickupArea}, Karachi` : 'Pickup area not set'}
            <span className="text-muted">(exact address stays private)</span>
          </div>
          <div className="flex items-center gap-2 text-ink">
            <Icon icon={faBoxOpen} className="h-4 w-4 shrink-0 text-emerald" />
            {Number(v.quantity) > 0 ? formatQuantity(Number(v.quantity), unitLabel(v.quantityUnit)) : 'Quantity not set'}
            <span className="text-muted">· {STORAGE_MAP[v.storageConditions]?.split(' (')[0]}</span>
          </div>
          <div className="flex items-center gap-2 text-ink">
            <Icon icon={faCalendarCheck} className="h-4 w-4 shrink-0 text-emerald" />
            {v.pickupWindowStart && v.pickupWindowEnd
              ? `${formatShortDateTime(karachiInputToISO(v.pickupWindowStart))} – ${formatShortDateTime(karachiInputToISO(v.pickupWindowEnd))}`
              : 'Pickup window not set'}
          </div>
        </dl>
      </div>
    </div>
  );

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          requestPublish();
        }}
        className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start"
        noValidate
      >
        <div className="space-y-6">
          <FormAlert message={formError} />

          <FormSection step={1} icon={faUtensils} title="Food details" description="Tell organizations what the food is and how much is available.">
            <Input
              id="don-title"
              label="Food title"
              maxLength={90}
              placeholder="e.g. Chicken biryani with raita — 40 servings"
              error={errors.title?.message}
              hint={`${(title || '').length} / 90 characters. A clear title gets faster requests.`}
              {...register('title')}
            />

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
                      className={cn(
                        'relative min-h-[64px] rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98]',
                        active
                          ? 'border-emerald bg-mint/70 text-softemerald shadow-soft ring-2 ring-emerald/15'
                          : 'border-line bg-graphite text-ink hover:border-emerald/40 hover:bg-canvas'
                      )}
                    >
                      {active ? (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald text-white">
                          <Icon icon={faCheck} className="h-3 w-3" />
                        </span>
                      ) : null}
                      <Icon icon={CATEGORY_ICONS[c.value] || faUtensils} className={cn('h-5 w-5', active ? 'text-softemerald' : 'text-emerald')} />
                      <span className="mt-1.5 block text-[13px] font-semibold leading-snug">{c.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-muted">{c.hint}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category ? <p className="field-error">{errors.category.message}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="don-quantity"
                label="Quantity"
                type="number"
                step="any"
                min="0.5"
                inputMode="decimal"
                placeholder="e.g. 40"
                className="num"
                error={errors.quantity?.message}
                {...register('quantity', { valueAsNumber: true })}
              />
              <Select id="don-unit" label="Quantity unit" error={errors.quantityUnit?.message} {...register('quantityUnit')}>
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="don-description" className="field-label mb-0">
                  Food description
                </label>
                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={aiBusy === 'describe'}
                  className="btn min-h-10 bg-mint px-3.5 text-xs font-semibold text-softemerald transition hover:bg-emerald-100 active:scale-[0.98] disabled:opacity-60"
                >
                  {aiBusy === 'describe' ? <Spinner className="h-3.5 w-3.5" /> : <Icon icon={faWandMagicSparkles} className="h-3.5 w-3.5" />}
                  {aiBusy === 'describe' ? 'Drafting…' : 'Generate with AI'}
                </button>
              </div>
              <textarea
                id="don-description"
                rows={5}
                maxLength={1500}
                placeholder="Describe the food, ingredients, packaging and anything a receiving organization should know…"
                {...register('description', {
                  onChange: () => {
                    // Once the donor edits an AI draft, it is no longer stored as untouched AI text.
                    if (aiGenerated) setValue('descriptionAiGenerated', false);
                  },
                })}
                className={cn('field-input resize-y', errors.description && 'field-input-error')}
                aria-invalid={!!errors.description}
              />
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                {errors.description ? (
                  <p className="field-error mt-0">{errors.description.message}</p>
                ) : (
                  <span className="field-hint mt-0">AI drafts are filled into this box for you to review and edit.</span>
                )}
                <span className="flex items-center gap-2">
                  {aiGenerated ? (
                    <Badge tone="mint">
                      <Icon icon={faRobot} className="h-3 w-3" /> AI draft — reviewed by you
                    </Badge>
                  ) : null}
                  <span className="num text-[11px] text-muted">{(description || '').trim().length} / 1500</span>
                </span>
              </div>
            </div>
          </FormSection>

          <FormSection
            step={2}
            icon={faTemperatureHalf}
            title="Timing & storage"
            description="Pickup times are in Pakistan Standard Time (Karachi)."
            action={
              <button
                type="button"
                onClick={runSafetyCheck}
                disabled={aiBusy === 'safety' || !category}
                className="btn min-h-10 border border-line bg-graphite px-3.5 text-xs font-semibold text-ink transition hover:border-emerald/40 hover:text-softemerald active:scale-[0.98] disabled:opacity-50"
                title={!category ? 'Choose a category first' : undefined}
              >
                {aiBusy === 'safety' ? <Spinner className="h-3.5 w-3.5" /> : <Icon icon={faRobot} className="h-3.5 w-3.5" />}
                {aiBusy === 'safety' ? 'Checking…' : 'AI food safety guidance'}
              </button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Input id="don-prep" label="Prepared on" type="datetime-local" error={errors.preparationAt?.message} {...register('preparationAt')} />
              <Input id="don-start" label="Pickup opens" type="datetime-local" error={errors.pickupWindowStart?.message} {...register('pickupWindowStart')} />
              <Input id="don-end" label="Pickup closes" type="datetime-local" error={errors.pickupWindowEnd?.message} {...register('pickupWindowEnd')} />
            </div>
            {preparationAt && pickupWindowEnd ? (
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="chip">
                  <Icon icon={faCalendarCheck} className="h-3.5 w-3.5 text-emerald" />
                  Prepared {formatShortDateTime(karachiInputToISO(preparationAt))}
                </span>
                <span className="chip">
                  <Icon icon={faCalendarCheck} className="h-3.5 w-3.5 text-emerald" />
                  Collect by {formatShortDateTime(karachiInputToISO(pickupWindowEnd))} · {timeUntil(karachiInputToISO(pickupWindowEnd))}
                </span>
              </p>
            ) : null}

            <div>
              <p className="field-label">Storage condition</p>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Storage condition">
                {STORAGE_CONDITIONS.map((s) => {
                  const active = storageConditions === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setValue('storageConditions', s.value, { shouldValidate: true, shouldDirty: true })}
                      className={cn(
                        'flex min-h-12 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-[13px] font-medium transition active:scale-[0.98]',
                        active
                          ? 'border-emerald bg-mint/70 text-softemerald shadow-soft ring-2 ring-emerald/15'
                          : 'border-line bg-graphite text-ink hover:border-emerald/40 hover:bg-canvas'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                          active ? 'border-emerald bg-emerald text-white' : 'border-line text-transparent'
                        )}
                      >
                        <Icon icon={faCheck} className="h-3 w-3" />
                      </span>
                      {s.label}
                    </button>
                  );
                })}
              </div>
              {errors.storageConditions ? <p className="field-error">{errors.storageConditions.message}</p> : null}
              <p className="field-hint">
                FoodBridge blocks listings that would be older than the safe window for the selected storage. For example,
                cooked meals held at room temperature must be collected within 6 hours of preparation.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="don-allergens"
                label="Allergens (optional)"
                placeholder="e.g. peanuts, milk, wheat gluten, eggs"
                hint="Comma-separated. Shown to organizations before they request."
                error={errors.allergens?.message}
                {...register('allergens')}
              />
              <Select id="don-packaging" label="Packaging (optional)" error={errors.packagingType?.message} {...register('packagingType')}>
                <option value="">Not specified</option>
                <option value="sealed_containers">Sealed containers</option>
                <option value="foil_trays">Foil trays</option>
                <option value="plastic_bags">Plastic bags</option>
                <option value="cardboard_boxes">Cardboard boxes</option>
                <option value="original_packaging">Original packaging</option>
                <option value="bulk_unpackaged">Bulk / unpackaged</option>
                <option value="other">Other</option>
              </Select>
              <Input
                id="don-handling"
                label="Handling instructions (optional)"
                placeholder="e.g. Keep refrigerated, reheat before serving"
                hint="Shown to organizations before they request."
                error={errors.handlingInstructions?.message}
                {...register('handlingInstructions')}
              />
              <Input
                id="don-quality"
                label="Quality notes (optional)"
                placeholder="e.g. Cooked today, sealed and untouched"
                error={errors.qualityNotes?.message}
                {...register('qualityNotes')}
              />
            </div>

            {safety ? (
              <div className="rounded-2xl border border-line bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Icon icon={(LEVEL_META[safety.level] || LEVEL_META.caution).icon} className="h-4 w-4 text-emerald" />
                    Food safety guidance
                  </p>
                  <Badge tone={(LEVEL_META[safety.level] || LEVEL_META.caution).tone}>
                    {(LEVEL_META[safety.level] || LEVEL_META.caution).label}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{safety.summary}</p>
                {safety.flags?.length ? (
                  <ul className="mt-3 space-y-1.5">
                    {safety.flags.map((flag) => (
                      <li key={flag} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#96690F]">
                        <Icon icon={faTriangleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {flag}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {safety.guidance?.length ? (
                  <ul className="mt-3 space-y-1.5">
                    {safety.guidance.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink/80">
                        <Icon icon={faCircleCheck} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-3 border-t border-line pt-2.5 text-[11px] leading-relaxed text-muted">{safety.disclaimer || SAFETY_DISCLAIMER}</p>
              </div>
            ) : null}
          </FormSection>

          <FormSection
            step={3}
            icon={faLocationDot}
            title="Pickup details"
            description="The area is shown publicly. The full address is shared only after you accept a request."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Select id="don-area" label="Pickup area" error={errors.pickupArea?.message} {...register('pickupArea')}>
                <option value="" disabled>
                  Select area
                </option>
                {AREA_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
              <Input
                id="don-address"
                label="Full pickup address (private)"
                autoComplete="street-address"
                placeholder="Building, street, landmark"
                error={errors.pickupAddress?.message}
                {...register('pickupAddress')}
              />
            </div>
            <Textarea
              id="don-instructions"
              label="Special instructions (optional)"
              rows={3}
              maxLength={500}
              placeholder="e.g. Ask for the kitchen manager at the back gate. Bring your own containers."
              className="resize-y"
              error={errors.specialInstructions?.message}
              {...register('specialInstructions')}
            />
          </FormSection>
        </div>

        {/* Side column: photo, live preview, publish */}
        <div className="space-y-6 xl:sticky xl:top-24">
          <section className="card overflow-hidden">
            <div className="relative aspect-[16/10] bg-emerald-50">
              <img src={previewSrc} alt="Food donation preview" className="h-full w-full object-cover" />
              {uploading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-graphite/70">
                  <Spinner className="h-7 w-7" />
                </div>
              ) : null}
              <div className="absolute left-3 top-3">
                <Badge tone="dark" className="bg-forest/90 backdrop-blur">
                  {category ? categoryLabel(category) : 'Food photo'}
                </Badge>
              </div>
            </div>
            <div className="space-y-3 p-5">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
                aria-label="Upload food photo"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  'flex min-h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-4 text-center transition active:scale-[0.99] disabled:opacity-60',
                  dragging ? 'border-emerald bg-mint/70' : 'border-line bg-soft/50 hover:border-emerald/50 hover:bg-mint/40'
                )}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-graphite text-emerald shadow-soft">
                  <Icon icon={uploading ? faImage : faCloudArrowUp} className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-ink">{uploading ? 'Uploading photo…' : 'Click to upload or drag a photo here'}</span>
                <span className="text-xs text-muted">JPEG, PNG or WebP up to 5 MB</span>
              </button>
              {imageUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setValue('imageUrl', '', { shouldDirty: true });
                    setUploadNote('');
                  }}
                  className="min-h-10 text-danger hover:bg-[#FBEAE7]"
                >
                  <Icon icon={faTrashCan} className="h-4 w-4" />
                  Remove photo
                </Button>
              ) : null}
              <Input
                id="don-image-url"
                label="Or paste an image URL"
                type="url"
                placeholder="https://…"
                value={imageUrl?.startsWith('/') ? '' : imageUrl || ''}
                onChange={(e) => setValue('imageUrl', e.target.value, { shouldDirty: true })}
                error={errors.imageUrl?.message}
              />
              <p className="field-hint mt-0">{uploadNote || 'If you do not upload a photo, a category image is shown.'}</p>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Listing preview</h2>
              <Badge tone={readyCount === checklist.length ? 'green' : 'slate'}>
                {readyCount}/{checklist.length} ready
              </Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">This is how verified organizations will see your donation.</p>
            <div className="mt-4">
              {listingPreview({
                title,
                description,
                category,
                imageUrl,
                quantity,
                quantityUnit,
                storageConditions,
                pickupArea,
                pickupWindowStart,
                pickupWindowEnd,
              })}
            </div>

            <ul className="mt-4 space-y-1.5">
              {checklist.map((item) => (
                <li key={item.label} className={cn('flex items-center gap-2 text-[13px]', item.done ? 'font-medium text-softemerald' : 'text-muted')}>
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                      item.done ? 'bg-mint text-softemerald' : 'bg-soft text-muted'
                    )}
                  >
                    <Icon icon={faCheck} className="h-3 w-3" />
                  </span>
                  {item.label}
                </li>
              ))}
            </ul>

            <label
              className={cn(
                'mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-[13px] leading-relaxed transition',
                errors.safetyAcknowledged ? 'border-danger/50 bg-[#FBEAE7]' : 'border-line bg-canvas hover:border-emerald/40'
              )}
            >
              <input type="checkbox" {...register('safetyAcknowledged')} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald" />
              <span className="text-ink/85">
                I confirm the details are accurate, the food is safe to donate, and I understand FoodBridge does not
                certify food as safe. Receiving organizations inspect it at handover.
              </span>
            </label>
            {errors.safetyAcknowledged ? <p className="field-error">{errors.safetyAcknowledged.message}</p> : null}

            <div className="mt-5 space-y-2.5">
              <Button type="button" onClick={requestPublish} loading={busy === 'publish'} disabled={!!busy} className="w-full" size="lg">
                {busy !== 'publish' ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
                {busy === 'publish' ? 'Publishing…' : 'Preview and publish'}
              </Button>
              <Button type="button" variant="outline" onClick={submitDraft} loading={busy === 'draft'} disabled={!!busy} className="min-h-11 w-full">
                {busy !== 'draft' ? <Icon icon={faFloppyDisk} className="h-4 w-4" /> : null}
                {busy === 'draft' ? 'Saving draft…' : 'Save as draft'}
              </Button>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
              <Icon icon={faCircleInfo} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Published donations are visible to verified welfare organizations immediately. Drafts stay private.
            </p>
          </section>
        </div>
      </form>

      <Modal
        open={!!previewValues}
        onClose={() => (!busy ? setPreviewValues(null) : null)}
        title={isEdit ? 'Preview before publishing' : 'Preview your donation'}
        description="Check everything once. Your exact address stays private until you accept a request."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreviewValues(null)} disabled={!!busy} className="min-h-11">
              Back to editing
            </Button>
            <Button
              onClick={() => previewValues && onSubmit(previewValues, 'publish')}
              loading={busy === 'publish'}
              className="min-h-11"
            >
              {busy !== 'publish' ? <Icon icon={faPaperPlane} className="h-4 w-4" /> : null}
              {busy === 'publish' ? 'Publishing…' : isEdit ? 'Save and publish' : 'Publish donation'}
            </Button>
          </>
        }
      >
        {previewValues ? (
          <div className="space-y-4">
            {listingPreview(previewValues)}
            <dl className="grid gap-2.5 text-[13px] sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-canvas p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Prepared</dt>
                <dd className="mt-1 font-semibold text-ink">{formatShortDateTime(karachiInputToISO(previewValues.preparationAt))}</dd>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Storage</dt>
                <dd className="mt-1 font-semibold text-ink">{STORAGE_MAP[previewValues.storageConditions]}</dd>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-3 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Private pickup address</dt>
                <dd className="mt-1 font-semibold text-ink">{previewValues.pickupAddress}</dd>
                <dd className="mt-0.5 text-xs text-muted">Shared only with the organization whose request you accept.</dd>
              </div>
              {previewValues.specialInstructions ? (
                <div className="rounded-xl border border-line bg-canvas p-3 sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Special instructions</dt>
                  <dd className="mt-1 whitespace-pre-line text-ink/85">{previewValues.specialInstructions}</dd>
                </div>
              ) : null}
            </dl>
            <p className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-mint/60 px-3.5 py-3 text-[13px] leading-relaxed text-softemerald">
              <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
              Safety rules are checked again on the server before your listing goes live.
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
