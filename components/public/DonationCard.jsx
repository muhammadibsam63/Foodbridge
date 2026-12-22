import Link from 'next/link';
import {
  faArrowRight,
  faBox,
  faCircleCheck,
  faClock,
  faHourglassHalf,
  faLocationDot,
  faSnowflake,
  faStore,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import FoodImage from '@/components/ui/FoodImage';
import { categoryImage, categoryLabel, STORAGE_MAP, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime, timeUntil } from '@/utils/format';
import { cn } from '@/utils/cn';

export default function DonationCard({ donation, href, showStatus = true }) {
  const image = donation.imageUrl || categoryImage(donation.category);
  const deadline = new Date(donation.pickupWindowEnd).getTime();
  const closingSoon = deadline - Date.now() < 3 * 3600 * 1000 && deadline > Date.now();
  const storage = STORAGE_MAP[donation.storageConditions]?.split(' (')[0];
  const donorLabel = donation.donorName || (donation.donorType ? `${donation.donorType} donor` : 'Registered donor');

  const title = <span className="line-clamp-1">{donation.title}</span>;

  return (
    <article className="group card card-hover flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/10] overflow-hidden bg-emerald-50">
        {href ? (
          <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
            <FoodImage src={image} alt={donation.title} className="transition duration-500 group-hover:scale-[1.05]" />
          </Link>
        ) : (
          <FoodImage src={image} alt={donation.title} className="transition duration-500 group-hover:scale-[1.05]" />
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-forest-900/45 to-transparent" aria-hidden="true" />
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5">
          <Badge tone="dark" className="bg-forest/90 backdrop-blur">
            {categoryLabel(donation.category)}
          </Badge>
          {donation.descriptionAiGenerated ? (
            <Badge tone="slate" className="border-white/40 bg-white/90 text-forest backdrop-blur">
              AI-assisted
            </Badge>
          ) : null}
        </div>
        {showStatus && donation.status ? (
          <div className="absolute right-3 top-3">
            <StatusBadge status={donation.status} className="shadow-soft" />
          </div>
        ) : null}
        <div className="absolute bottom-3 left-3">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-soft backdrop-blur',
              closingSoon ? 'bg-[#FDF4DF]/95 text-[#8A5A00]' : 'bg-white/95 text-forest'
            )}
          >
            <Icon icon={closingSoon ? faHourglassHalf : faClock} className="h-3 w-3" />
            {donation.status === 'completed' ? 'Pickup completed' : timeUntil(donation.pickupWindowEnd)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-extrabold leading-snug text-ink">
          {href ? (
            <Link href={href} className="transition hover:text-forest">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-muted">{donation.description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
          <div className="rounded-xl bg-soft px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Icon icon={faBox} className="h-3 w-3 text-emerald" />
              Quantity
            </dt>
            <dd className="num mt-1 font-bold text-ink">
              {formatQuantity(donation.quantity, unitLabel(donation.quantityUnit))}
            </dd>
          </div>
          <div className="rounded-xl bg-soft px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Icon icon={faLocationDot} className="h-3 w-3 text-emerald" />
              Pickup area
            </dt>
            <dd className="mt-1 truncate font-bold text-ink" title={`${donation.pickupArea}, Karachi`}>
              {donation.pickupArea}
            </dd>
          </div>
          <div className="col-span-2 flex items-center gap-2 px-1 pt-1 text-muted">
            <Icon icon={faClock} className="h-3.5 w-3.5 shrink-0 text-emerald" />
            <span>
              Pickup by <span className="font-semibold text-ink">{formatShortDateTime(donation.pickupWindowEnd)}</span>
            </span>
            {storage ? (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 font-medium">
                <Icon icon={faSnowflake} className="h-3.5 w-3.5 text-emerald" />
                {storage}
              </span>
            ) : null}
          </div>
        </dl>

        <div className="mt-auto pt-5">
          <div className="flex items-center gap-2.5 border-t border-line pt-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
              <Icon icon={faStore} className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-[13px] font-bold text-ink">
                <span className="truncate">{donorLabel}</span>
                <Icon icon={faCircleCheck} className="h-3.5 w-3.5 shrink-0 text-emerald" />
              </p>
              <p className="text-[11px] text-muted">
                {donation.donorType && donation.donorName ? `${donation.donorType} · ` : ''}Listed {relativeTime(donation.createdAt)}
              </p>
            </div>
            {href ? (
              <Link
                href={href}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-mint px-3.5 py-2.5 text-[13px] font-bold text-forest transition hover:bg-forest hover:text-white active:scale-[0.97]"
                aria-label={`View details of ${donation.title}`}
              >
                View Details
                <Icon icon={faArrowRight} className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
