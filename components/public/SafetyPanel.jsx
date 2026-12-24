import {
  faBoxOpen,
  faCircleCheck,
  faClock,
  faShieldHalved,
  faTemperatureHalf,
  faTriangleExclamation,
  faUtensils,
  faWheatAwn,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { STORAGE_MAP } from '@/lib/constants';
import { cn } from '@/utils/cn';

/*
 * Food-safety summary for a donation. Defensive by design: every field is
 * optional, several backend spellings are accepted, and the panel renders
 * only the facts that exist. It never certifies food as safe.
 */
const LEVEL_META = {
  ok: { label: 'No concerns from the details given', icon: faCircleCheck, tone: 'border-emeralddeep/50 bg-[#223128] text-[#9DBFA9]' },
  low: { label: 'Low concern from the details given', icon: faCircleCheck, tone: 'border-emeralddeep/50 bg-[#223128] text-[#9DBFA9]' },
  caution: { label: 'Needs attention at handover', icon: faTriangleExclamation, tone: 'border-amberbrand/40 bg-[#332B1C] text-[#D9B878]' },
  medium: { label: 'Needs attention at handover', icon: faTriangleExclamation, tone: 'border-amberbrand/40 bg-[#332B1C] text-[#D9B878]' },
  high_risk: { label: 'High risk — inspect carefully', icon: faShieldHalved, tone: 'border-mutedred/40 bg-[#3A2622] text-[#D89A91]' },
  high: { label: 'High risk — inspect carefully', icon: faShieldHalved, tone: 'border-mutedred/40 bg-[#3A2622] text-[#D89A91]' },
};

function asList(value) {
  if (Array.isArray(value)) return value.map(String).map((v) => v.trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
}

export default function SafetyPanel({ donation, className }) {
  if (!donation) return null;
  const safety = donation.foodSafety || donation.safety || {};
  const level = String(safety.level || donation.safetyLevel || '').toLowerCase();
  const allergens = asList(donation.allergens ?? safety.allergens);
  const packaging = donation.packagingType || donation.packaging || safety.packaging || '';
  const temperature = donation.temperatureNote || donation.storageTemperature || safety.temperature || '';
  const expiry = donation.expiryAt || donation.bestBefore || donation.useBy || safety.expiryAt || '';
  const flags = asList(safety.flags || donation.safetyFlags);
  const acknowledged = Boolean(donation.safetyAcknowledged);
  const prepared = donation.preparedAt || donation.preparationAt || '';
  const storage = donation.storageConditions ? STORAGE_MAP[donation.storageConditions] || donation.storageConditions : '';
  const handling = donation.handlingInstructions || '';
  const quality = donation.qualityNotes || '';
  const fmt = (v) => new Date(v).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });

  const rows = [
    allergens.length
      ? { icon: faWheatAwn, label: 'Allergens declared by donor', value: allergens.join(', ') }
      : null,
    packaging ? { icon: faBoxOpen, label: 'Packaging', value: String(packaging).replaceAll('_', ' ') } : null,
    temperature ? { icon: faTemperatureHalf, label: 'Holding temperature', value: String(temperature) } : null,
    expiry ? { icon: faClock, label: 'Best before / use by', value: fmt(expiry) } : null,
    prepared ? { icon: faClock, label: 'Prepared', value: fmt(prepared) } : null,
    storage ? { icon: faTemperatureHalf, label: 'Storage', value: String(storage) } : null,
    handling ? { icon: faShieldHalved, label: 'Handling instructions', value: handling } : null,
    quality ? { icon: faCircleCheck, label: 'Quality notes', value: quality } : null,
  ].filter(Boolean);

  if (!level && !rows.length && !flags.length && !acknowledged) return null;
  const meta = LEVEL_META[level];

  return (
    <section className={cn('card p-5 sm:p-6', className)} aria-label="Food safety details">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ivory">
          <span className="icon-tile h-9 w-9 rounded-xl">
            <Icon icon={faShieldHalved} className="h-4 w-4" />
          </span>
          Food safety
        </h3>
        {meta ? (
          <span className={cn('badge', meta.tone)}>
            <Icon icon={meta.icon} className="h-3 w-3" aria-hidden="true" />
            {meta.label}
          </span>
        ) : null}
      </div>

      {rows.length ? (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="rounded-2xl border border-line bg-charcoal/60 px-4 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <Icon icon={row.icon} className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                {row.label}
              </dt>
              <dd className="mt-1 break-words text-sm font-semibold capitalize text-cream">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {flags.length ? (
        <ul className="mt-4 space-y-1.5">
          {flags.map((flag) => (
            <li key={flag} className="flex items-start gap-2 text-sm leading-relaxed text-[#D9B878]">
              <Icon icon={faTriangleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {flag}
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-4 flex items-start gap-2 border-t border-line pt-3.5 text-xs leading-relaxed text-muted">
        <Icon icon={faUtensils} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
        {acknowledged
          ? 'The donor confirmed these details are accurate. FoodBridge does not certify food as safe — the receiving organization inspects every donation at handover.'
          : 'FoodBridge does not certify food as safe — the receiving organization inspects every donation at handover.'}
      </p>
    </section>
  );
}
