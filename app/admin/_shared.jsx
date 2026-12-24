'use client';

// Shared building blocks for the admin portal only.
import {
  faBuilding,
  faCircleExclamation,
  faFileLines,
  faGlobe,
  faLocationDot,
  faPhone,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { categoryLabel } from '@/lib/constants';
import { cn } from '@/utils/cn';

export const ORG_STATUS_TONES = { approved: 'green', pending: 'amber', rejected: 'red' };

export function ErrorCard({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center" role="alert">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3A2622] text-[#D89A91]">
        <Icon icon={faCircleExclamation} className="h-6 w-6" />
      </span>
      <p className="mt-4 max-w-md text-sm font-medium leading-relaxed text-ink">{message || 'Something went wrong while loading this page.'}</p>
      {onRetry ? (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function DialogError({ message }) {
  if (!message) return null;
  return (
    <p className="mb-3 flex items-start gap-2 rounded-xl border border-[#5A3A34] bg-[#3A2622] px-3.5 py-2.5 text-sm text-[#D89A91]" role="alert">
      <Icon icon={faCircleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function DetailItem({ icon, label, children, className }) {
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border border-line bg-soft/60 p-3 text-[13px] text-ink/90', className)}>
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-graphite text-emerald shadow-soft">
        <Icon icon={icon} className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 break-words">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</span>
        {children}
      </span>
    </div>
  );
}

function isImageUrl(url) {
  return /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(String(url || ''));
}

export function DocumentList({ documents }) {
  if (!documents?.length) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-soft/50 px-3.5 py-3 text-[13px] leading-relaxed text-muted">
        No document links were submitted. Ask the organization to add documents to its profile if you need them before deciding.
      </p>
    );
  }
  return (
    <ul className="space-y-2.5">
      {documents.map((doc, index) => (
        <li key={index} className="overflow-hidden rounded-xl border border-line bg-soft/50">
          {isImageUrl(doc.url) ? (
            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="block bg-canvas">
              <img src={doc.url} alt={doc.name || `Document ${index + 1}`} className="max-h-56 w-full object-contain" loading="lazy" />
            </a>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]">
            <span className="inline-flex min-w-0 items-center gap-2 font-medium text-ink">
              <Icon icon={faFileLines} className="h-4 w-4 shrink-0 text-emerald" />
              <span className="truncate">{doc.name || `Document ${index + 1}`}</span>
            </span>
            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="link shrink-0">
              Open document
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Full organization application details (used by Organizations + Verification). */
export function OrgDetails({ org }) {
  if (!org) return null;
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <DetailItem icon={faUser} label="Contact person">{org.contactPerson}</DetailItem>
        <DetailItem icon={faPhone} label="Phone">{org.phone}</DetailItem>
        <DetailItem icon={faLocationDot} label="Address">{org.address}, {org.area}, Karachi</DetailItem>
        <DetailItem icon={faTruckFast} label="Capacity & transport">
          {org.capacityPerDay} meals/day · {org.vehicleType || 'Transport not specified'}
        </DetailItem>
        <DetailItem icon={faFileLines} label="Registration no.">{org.regNumber}</DetailItem>
        <DetailItem icon={faBuilding} label="Account">
          <span className="break-all">{org.accountName ? `${org.accountName} · ` : ''}{org.accountEmail}</span>
        </DetailItem>
      </div>

      {org.website ? (
        <a href={org.website} target="_blank" rel="noopener noreferrer" className="link inline-flex max-w-full items-center gap-1.5 break-all text-sm">
          <Icon icon={faGlobe} className="h-4 w-4 shrink-0" /> {org.website}
        </a>
      ) : null}

      <div>
        <h3 className="text-sm font-bold text-ink">About the organization</h3>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{org.description || 'No description provided.'}</p>
      </div>

      <div>
        <h3 className="text-sm font-bold text-ink">Food types handled</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(org.foodTypes || []).length ? (
            org.foodTypes.map((type) => (
              <Badge key={type} tone="mint">{categoryLabel(type)}</Badge>
            ))
          ) : (
            <span className="text-[13px] text-muted">None specified.</span>
          )}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-ink">Supporting documents</h3>
        <DocumentList documents={org.documents} />
      </div>
    </div>
  );
}

