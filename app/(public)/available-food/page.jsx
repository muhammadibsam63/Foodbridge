import Link from 'next/link';
import {
  faArrowRight,
  faArrowUpWideShort,
  faHandHoldingHeart,
  faLocationDot,
  faShieldHalved,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import { AREA_NAMES, CATEGORIES, CATEGORY_VALUES, SAFETY_DISCLAIMER, categoryLabel } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { publicDonation } from '@/lib/shapes';
import { escapeRegex } from '@/lib/api';
import FoodFilters from '@/components/public/FoodFilters';
import DonationCard from '@/components/public/DonationCard';
import PaginationLinks from '@/components/public/PaginationLinks';
import PageHero from '@/components/public/PageHero';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';
import { cn } from '@/utils/cn';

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
  const hasFilters = Boolean(q || category || area);
  const sortLabel = sort === 'soonest' ? 'Pickup soonest' : sort === 'newest' ? 'Newest first' : 'Largest quantity';

  return (
    <>
      <PageHero
        eyebrow="Available Food"
        title={
          <>
            Live food donations <span className="text-emerald">in Karachi</span>
          </>
        }
        description="Browse surplus food listed by donors. Verified welfare organizations can sign in to request a donation. Listings show the approximate pickup area only."
      >
        <div className="mt-7 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-mint/80 px-3.5 py-1.5 text-xs font-bold text-forest">
            <span className="h-2 w-2 animate-pulseSoft rounded-full bg-emerald" aria-hidden="true" />
            <span className="num">{total}</span> {total === 1 ? 'donation' : 'donations'} live now
          </span>
          <span className="chip">
            <Icon icon={faShieldHalved} className="h-3.5 w-3.5 text-emerald" />
            Verified organizations request food
          </span>
          <span className="chip">
            <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald" />
            Approximate area only
          </span>
        </div>
      </PageHero>

      <section className="bg-canvas py-10 sm:py-12">
        <div className="container-x">
          <Reveal>
            <FoodFilters basePath="/available-food" initial={{ q, category, area, sort }} />
          </Reveal>

          {/* Category quick browse */}
          <Reveal delay={0.05} className="scrollbar-thin mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Browse by category">
            <Link
              href="/available-food"
              aria-current={!category ? 'page' : undefined}
              className={cn(
                'chip shrink-0 px-4 py-2 text-[13px] transition active:scale-[0.97]',
                !category ? 'border-forest bg-forest text-white shadow-soft' : 'hover:border-emerald/40 hover:bg-mint'
              )}
            >
              All food
            </Link>
            {CATEGORIES.map((item) => (
              <Link
                key={item.value}
                href={`/available-food?category=${item.value}${area ? `&area=${encodeURIComponent(area)}` : ''}`}
                aria-current={category === item.value ? 'page' : undefined}
                className={cn(
                  'chip shrink-0 px-4 py-2 text-[13px] transition active:scale-[0.97]',
                  category === item.value
                    ? 'border-forest bg-forest text-white shadow-soft'
                    : 'hover:border-emerald/40 hover:bg-mint'
                )}
              >
                {item.label}
              </Link>
            ))}
          </Reveal>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-muted" role="status">
              <span className="num font-display text-lg font-extrabold text-ink">{total}</span>{' '}
              {total === 1 ? 'donation' : 'donations'} found
              {hasFilters ? (
                <>
                  {' '}for your filters
                  {category ? <> in <span className="font-semibold text-ink">{categoryLabel(category)}</span></> : null}
                  {area ? <> near <span className="font-semibold text-ink">{area}</span></> : null}
                </>
              ) : (
                ' across Karachi'
              )}
              {totalPages > 1 ? (
                <span className="text-muted">
                  {' '}· Page <span className="num font-semibold text-ink">{page}</span> of{' '}
                  <span className="num font-semibold text-ink">{totalPages}</span>
                </span>
              ) : null}
            </p>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-muted shadow-soft">
              <Icon icon={faArrowUpWideShort} className="h-3.5 w-3.5 text-emerald" />
              Sorted by: <span className="text-forest">{sortLabel}</span>
            </p>
          </div>

          {donations.length ? (
            <Reveal stagger className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {donations.map((donation) => (
                <DonationCard key={donation._id} donation={donation} href={`/available-food/${donation._id}`} />
              ))}
            </Reveal>
          ) : (
            <Reveal className="card mt-8 overflow-hidden shadow-lift">
              <div className="relative px-6 py-12 text-center sm:px-12">
                <div
                  className="pointer-events-none absolute inset-0 opacity-50"
                  style={{ backgroundImage: 'radial-gradient(rgba(18,134,90,0.12) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
                  aria-hidden="true"
                />
                <div className="relative mx-auto max-w-lg">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-mint text-forest shadow-soft">
                    <Icon icon={faUtensils} className="h-7 w-7" />
                  </span>
                  <h2 className="mt-5 font-display text-2xl font-extrabold text-ink">
                    {hasFilters ? 'No donations match your filters' : 'No live donations right now'}
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">
                    {hasFilters
                      ? 'Try a different category, area or search term, or clear the filters to see everything available in Karachi.'
                      : 'When a donor lists surplus food in Karachi it appears here with its quantity, area and pickup deadline. Check back soon, or be the first to donate.'}
                  </p>
                  <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                    {hasFilters ? (
                      <>
                        <Button href="/available-food">
                          Clear all filters
                          <Icon icon={faArrowRight} className="h-4 w-4" />
                        </Button>
                        <Button href="/register/donor" variant="outline">
                          <Icon icon={faHandHoldingHeart} className="h-4 w-4 text-emerald" />
                          Donate Food
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button href="/register/donor">
                          <Icon icon={faHandHoldingHeart} className="h-4 w-4" />
                          Donate Food
                        </Button>
                        <Button href="/register/welfare" variant="outline">
                          Register Organization
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          <PaginationLinks
            className="mt-10"
            page={page}
            totalPages={totalPages}
            basePath="/available-food"
            params={{ q, category, area, sort: sort !== 'soonest' ? sort : '' }}
          />

          <Reveal className="mt-10 flex items-start gap-3.5 rounded-3xl border border-line bg-white px-5 py-4 text-[13px] leading-relaxed text-muted shadow-card sm:px-6">
            <span className="icon-tile h-10 w-10 shrink-0 rounded-xl">
              <Icon icon={faShieldHalved} className="h-4 w-4" />
            </span>
            <p>
              <strong className="font-bold text-ink">Food safety note:</strong> {SAFETY_DISCLAIMER} AI-generated
              descriptions are reviewed by the donor before publishing. Exact pickup addresses are shared only with the
              organization whose request the donor accepts.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
