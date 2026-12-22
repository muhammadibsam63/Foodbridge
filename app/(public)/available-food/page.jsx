import { UtensilsCrossed } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import { AREA_NAMES, CATEGORY_VALUES, SAFETY_DISCLAIMER } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { publicDonation } from '@/lib/shapes';
import { escapeRegex } from '@/lib/api';
import FoodFilters from '@/components/public/FoodFilters';
import DonationCard from '@/components/public/DonationCard';
import PaginationLinks from '@/components/public/PaginationLinks';
import EmptyState from '@/components/ui/EmptyState';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Available Food',
  description: 'Browse live food donations available for pickup by verified welfare organizations across Karachi.',
};

const LIMIT = 9;

export default async function AvailableFoodPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || '').trim().slice(0, 80);
  const category = CATEGORY_VALUES.includes(String(sp.category || '')) ? String(sp.category) : '';
  const area = AREA_NAMES.includes(String(sp.area || '')) ? String(sp.area) : '';
  const sort = ['soonest', 'newest', 'quantity'].includes(String(sp.sort || '')) ? String(sp.sort) : 'soonest';
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);

  await connectDB();
  await expireStaleDonations();

  const query = { status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: new Date() } };
  if (category) query.category = category;
  if (area) query.pickupArea = area;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    query.$or = [{ title: rx }, { description: rx }, { pickupArea: rx }];
  }

  const sortMap = { soonest: { pickupWindowEnd: 1 }, newest: { createdAt: -1 }, quantity: { quantity: -1 } };

  const [docs, total] = await Promise.all([
    Donation.find(query)
      .sort(sortMap[sort])
      .skip((page - 1) * LIMIT)
      .limit(LIMIT)
      .lean(),
    Donation.countDocuments(query),
  ]);

  const donorIds = [...new Set(docs.map((d) => String(d.donor)))];
  const profiles = await DonorProfile.find({ user: { $in: donorIds } }).select('user donorType').lean();
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
  const donations = docs.map((d) => publicDonation({ ...d, donorType: profileMap.get(String(d.donor))?.donorType || null }));
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-x py-12 sm:py-14">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Available Food</span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-[42px] sm:leading-tight">
              Live food donations in Karachi
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              Browse surplus food listed by donors. Verified welfare organizations can sign in to request a donation.
              Listings show the approximate pickup area only.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-canvas py-10">
        <div className="container-x">
          <FoodFilters basePath="/available-food" initial={{ q, category, area, sort }} />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted">
              <span className="num font-semibold text-ink">{total}</span> {total === 1 ? 'donation' : 'donations'} found
              {q || category || area ? ' for your filters' : ' across Karachi'}
            </p>
            <p className="rounded-full border border-line bg-white px-3 py-1 text-xs text-muted">Sorted by: {sort === 'soonest' ? 'pickup soonest' : sort === 'newest' ? 'newest first' : 'largest quantity'}</p>
          </div>

          {donations.length ? (
            <Reveal stagger className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {donations.map((donation) => (
                <DonationCard key={donation._id} donation={donation} href={`/available-food/${donation._id}`} />
              ))}
            </Reveal>
          ) : (
            <EmptyState
              className="mt-8"
              icon={UtensilsCrossed}
              title={q || category || area ? 'No donations match your filters' : 'No live donations right now'}
              description={
                q || category || area
                  ? 'Try a different category, area or search term, or reset the filters to see everything available.'
                  : 'When a donor lists surplus food in Karachi it appears here. Check back soon or be the first to donate.'
              }
              action={
                q || category || area ? (
                  <Button href="/available-food" variant="outline">
                    Clear all filters
                  </Button>
                ) : (
                  <Button href="/register/donor">Donate Food</Button>
                )
              }
            />
          )}

          <PaginationLinks
            className="mt-10"
            page={page}
            totalPages={totalPages}
            basePath="/available-food"
            params={{ q, category, area, sort: sort !== 'soonest' ? sort : '' }}
          />

          <p className="mt-10 rounded-2xl border border-line bg-white px-5 py-4 text-[13px] leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Food safety note:</strong> {SAFETY_DISCLAIMER} AI-generated
            descriptions are reviewed by the donor before publishing.
          </p>
        </div>
      </section>
    </>
  );
}
