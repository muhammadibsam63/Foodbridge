import Link from 'next/link';
import { ArrowRight, Clock, MapPin, Package } from 'lucide-react';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import FoodImage from '@/components/ui/FoodImage';
import { categoryImage, categoryLabel, STORAGE_MAP, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime, timeUntil } from '@/utils/format';

export default function DonationCard({ donation, href, showStatus = true }) {
  const image = donation.imageUrl || categoryImage(donation.category);
  const closingSoon = new Date(donation.pickupWindowEnd).getTime() - Date.now() < 3 * 3600 * 1000;
  return (
    <article className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[16/10] overflow-hidden bg-emerald-50">
        <FoodImage src={image} alt={donation.title} className="transition duration-500 group-hover:scale-[1.04]" />
        <div className="absolute left-3 top-3">
          <Badge tone="dark" className="bg-forest/90 backdrop-blur">
            {categoryLabel(donation.category)}
          </Badge>
        </div>
        {showStatus && donation.status ? (
          <div className="absolute right-3 top-3">
            <StatusBadge status={donation.status} className="shadow-soft" />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 font-display text-lg font-bold text-ink">{donation.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{donation.description}</p>

        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex items-center gap-2 text-ink">
            <MapPin className="h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
            <span>{donation.pickupArea}, Karachi</span>
          </div>
          <div className="flex items-center gap-2 text-ink">
            <Package className="h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
            <span>
              {formatQuantity(donation.quantity, unitLabel(donation.quantityUnit))} · {STORAGE_MAP[donation.storageConditions]?.split(' (')[0]}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Clock className="h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
            <span>Pickup by {formatShortDateTime(donation.pickupWindowEnd)}</span>
            {donation.status !== 'completed' ? (
              <span className={closingSoon ? 'ml-auto shrink-0 font-semibold text-[#8A5A00]' : 'ml-auto shrink-0 font-semibold text-forest'}>
                {timeUntil(donation.pickupWindowEnd)}
              </span>
            ) : null}
          </div>
        </dl>

        {href ? (
          <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
            <span className="text-xs text-muted">Listed {relativeTime(donation.createdAt)}</span>
            <Link
              href={href}
              className="inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-emerald transition hover:text-forest"
              aria-label={`View details of ${donation.title}`}
            >
              View details
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </div>
    </article>
  );
}
