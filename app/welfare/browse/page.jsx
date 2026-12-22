import { faBookOpen, faLocationDot, faShieldHalved, faUtensils } from '@fortawesome/free-solid-svg-icons';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import WelfareOrganization from '@/models/WelfareOrganization';
import { getCurrentUser } from '@/lib/auth';
import { AREA_NAMES, CATEGORY_VALUES, SAFETY_DISCLAIMER } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { publicDonation } from '@/lib/shapes';
import { escapeRegex } from '@/lib/api';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { AlertBanner } from '@/components/dashboard/blocks';
import FoodFilters from '@/components/public/FoodFilters';
import DonationCard from '@/components/public/DonationCard';
import PaginationLinks from '@/components/public/PaginationLinks';
import EmptyState from '@/components/ui/EmptyState';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';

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
        <AlertBanner
          className="mb-5"
          tone="amber"
          icon={faShieldHalved}
          title={org?.verificationStatus === 'rejected' ? 'Your organization is not verified' : 'Verification pending'}
          action={
            <Button href="/welfare/profile" variant="outline" size="sm" className="min-h-10">
              Open organization profile
            </Button>
          }
        >
          {org?.verificationStatus === 'rejected'
            ? 'Update your profile and resubmit it to request food.'
            : 'Your organization is waiting for admin verification. You can browse now and request donations once you are approved.'}
        </AlertBanner>
      ) : null}

      <FoodFilters basePath="/welfare/browse" initial={{ q, category, area, sort, minQuantity: minQuantity ? String(minQuantity) : '' }} showQuantity />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 text-sm">
        <p className="text-muted">
          <span className="num font-semibold text-ink">{total}</span> {total === 1 ? 'donation' : 'donations'} match your filters
          {sort === 'soonest' ? ' · closing soonest first' : sort === 'newest' ? ' · newest first' : ' · largest quantity first'}
        </p>
        {org ? (
          <p className="chip">
            <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald" />
            Your area: {org.area} · {org.foodTypes.length} food types handled
          </p>
        ) : null}
      </div>

      {donations.length ? (
        <Stagger depKey={`${page}-${q}-${category}-${area}-${sort}-${minQuantity}`} className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {donations.map((donation) => {
            const existing = requestMap.get(String(donation._id));
            return (
              <div key={donation._id} className="flex flex-col">
                <DonationCard donation={donation} href={`/welfare/browse/${donation._id}`} />
                {existing ? (
                  <p className="mt-2 flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-center text-xs font-semibold text-muted">
                    Your request status: <StatusBadge status={existing} />
                  </p>
                ) : null}
              </div>
            );
          })}
        </Stagger>
      ) : (
        <EmptyState
          className="mt-6"
          icon={hasFilters ? faUtensils : faBookOpen}
          title={hasFilters ? 'No donations match your filters' : 'No live donations right now'}
          description={
            hasFilters
              ? 'Try a wider area, another category, a lower minimum quantity or clear the filters.'
              : 'When donors list surplus food in Karachi, it appears here. Check back soon.'
          }
          action={
            hasFilters ? (
              <Button href="/welfare/browse" variant="outline">
                Clear all filters
              </Button>
            ) : (
              <Button href="/welfare" variant="outline">
                Back to overview
              </Button>
            )
          }
        />
      )}

      <PaginationLinks className="mt-8" page={page} totalPages={totalPages} basePath="/welfare/browse" params={params} />

      <p className="mt-8 flex items-start gap-2.5 rounded-2xl border border-line bg-white px-5 py-4 text-[13px] leading-relaxed text-muted">
        <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
        <span>
          <strong className="font-semibold text-ink">Food safety note:</strong> {SAFETY_DISCLAIMER}
        </span>
      </p>
    </div>
  );
}
