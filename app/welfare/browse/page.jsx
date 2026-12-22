import { BookOpen, ShieldAlert, UtensilsCrossed } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import WelfareOrganization from '@/models/WelfareOrganization';
import { getCurrentUser } from '@/lib/auth';
import { AREA_NAMES, CATEGORY_VALUES, SAFETY_DISCLAIMER } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { publicDonation } from '@/lib/shapes';
import { escapeRegex } from '@/lib/api';
import PageHeader from '@/components/dashboard/PageHeader';
import FoodFilters from '@/components/public/FoodFilters';
import DonationCard from '@/components/public/DonationCard';
import PaginationLinks from '@/components/public/PaginationLinks';
import EmptyState from '@/components/ui/EmptyState';
import Button from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Browse Available Food' };

const LIMIT = 9;

export default async function WelfareBrowsePage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || '').trim().slice(0, 80);
  const category = CATEGORY_VALUES.includes(String(sp.category || '')) ? String(sp.category) : '';
  const area = AREA_NAMES.includes(String(sp.area || '')) ? String(sp.area) : '';
  const sort = ['soonest', 'newest', 'quantity'].includes(String(sp.sort || '')) ? String(sp.sort) : 'soonest';
  const minQuantityRaw = Number(sp.minQuantity);
  const minQuantity = Number.isFinite(minQuantityRaw) && minQuantityRaw > 0 ? minQuantityRaw : '';
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);

  const user = await getCurrentUser();
  await connectDB();
  await expireStaleDonations();

  const [org, myRequests] = await Promise.all([
    WelfareOrganization.findOne({ user: user.id }).lean(),
    Donation.db.model('DonationRequest').find({ organization: user.id }).select('donation status').lean(),
  ]);
  const requestMap = new Map(myRequests.map((r) => [String(r.donation), r.status]));
  const approved = org?.verificationStatus === 'approved';

  const query = { status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: new Date() } };
  if (category) query.category = category;
  if (area) query.pickupArea = area;
  if (minQuantity) query.quantity = { $gte: minQuantity };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    query.$or = [{ title: rx }, { description: rx }, { pickupArea: rx }];
  }
  const sortMap = { soonest: { pickupWindowEnd: 1 }, newest: { createdAt: -1 }, quantity: { quantity: -1 } };

  const [docs, total] = await Promise.all([
    Donation.find(query).sort(sortMap[sort]).skip((page - 1) * LIMIT).limit(LIMIT).lean(),
    Donation.countDocuments(query),
  ]);
  const donations = docs.map((d) => publicDonation(d));
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const params = { q, category, area, sort: sort !== 'soonest' ? sort : '', minQuantity };
  const hasFilters = Boolean(q || category || area || minQuantity);

  return (
    <div>
      <PageHeader
        eyebrow="Browse"
        title="Browse available food"
        description="Live donations from Karachi donors. Open a listing to see full details and send a request."
      />

      {!approved ? (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#F6E3B4] bg-[#FDF8EA] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#8A5A00]" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-[#7a5200]">
              {org?.verificationStatus === 'rejected'
                ? 'Your organization is not verified. Update your profile and resubmit it to request food.'
                : 'Your organization is waiting for admin verification. You can browse now and request donations once you are approved.'}
            </p>
          </div>
          <Button href="/welfare/profile" variant="outline" size="sm" className="shrink-0">Open organization profile</Button>
        </div>
      ) : null}

      <FoodFilters basePath="/welfare/browse" initial={{ q, category, area, sort, minQuantity: minQuantity ? String(minQuantity) : '' }} showQuantity />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted">
          <span className="num font-semibold text-ink">{total}</span> {total === 1 ? 'donation' : 'donations'} match your filters
        </p>
        {org ? (
          <p className="rounded-full border border-line bg-white px-3 py-1 text-xs text-muted">Your area: {org.area} · {org.foodTypes.length} food types handled</p>
        ) : null}
      </div>

      {donations.length ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {donations.map((donation) => {
            const existing = requestMap.get(String(donation._id));
            return (
              <div key={donation._id} className="flex flex-col">
                <DonationCard donation={donation} href={`/welfare/browse/${donation._id}`} />
                {existing ? (
                  <p className="mt-2 rounded-xl border border-line bg-white px-3.5 py-2 text-center text-xs font-semibold text-muted">
                    Your request status: <span className="text-forest">{existing.replaceAll('_', ' ')}</span>
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          className="mt-6"
          icon={hasFilters ? UtensilsCrossed : BookOpen}
          title={hasFilters ? 'No donations match your filters' : 'No live donations right now'}
          description={
            hasFilters
              ? 'Try a wider area, another category, a lower minimum quantity or clear the filters.'
              : 'When donors list surplus food in Karachi, it appears here. Check back soon.'
          }
          action={hasFilters ? <Button href="/welfare/browse" variant="outline">Clear all filters</Button> : <Button href="/welfare" variant="outline">Back to overview</Button>}
        />
      )}

      <PaginationLinks className="mt-8" page={page} totalPages={totalPages} basePath="/welfare/browse" params={params} />

      <p className="mt-8 rounded-2xl border border-line bg-white px-5 py-4 text-[13px] leading-relaxed text-muted">
        <strong className="font-semibold text-ink">Food safety note:</strong> {SAFETY_DISCLAIMER}
      </p>
    </div>
  );
}
