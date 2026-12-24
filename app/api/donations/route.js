import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail, parsePagination } from '@/lib/api';
import { donationSchema } from '@/lib/validation';
import { AREA_MAP, NOTIFICATION_TYPES } from '@/lib/constants';
import { buildLiveDonationQuery, donationSortSpec } from '@/lib/search';
import { expireStaleDonations, statusHistoryEntry } from '@/lib/lifecycle';
import { logActivity } from '@/lib/activity';
import { notifyAdmins } from '@/lib/notifications';
import { publicDonation } from '@/lib/shapes';
import { getPlatformConfig } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// Public listing: only live, requestable donations. Private pickup addresses are never returned.
export async function GET(req) {
  try {
    await connectDB();
    await expireStaleDonations();

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 9, maxLimit: 24 });
    const sort = searchParams.get('sort') || 'soonest';
    if (!['soonest', 'newest', 'quantity'].includes(sort)) {
      return fail('Unrecognised sort value. Use soonest, newest or quantity.', 400);
    }

    // Shared browse logic (lib/search.js): tokenised search so extra spaces,
    // "&"/"and" and word order don't hide donations; accepted donations are
    // excluded by design. Unrecognised filter values fail loudly instead of
    // silently returning unfiltered results.
    const { query, applied, invalid } = buildLiveDonationQuery({
      q: (searchParams.get('q') || '').slice(0, 80),
      category: searchParams.get('category') || '',
      area: searchParams.get('area') || '',
      minQuantity: searchParams.get('minQuantity') ?? '',
    });
    if (invalid.length) {
      return fail(`Unrecognised filter value: ${invalid.join(', ')}. Clear the filter or pick a listed value.`, 400);
    }
    const sortSpec = donationSortSpec(sort);

    const [docs, total] = await Promise.all([
      Donation.find(query).sort(sortSpec).skip(skip).limit(limit).lean(),
      Donation.countDocuments(query),
    ]);

    const donorIds = [...new Set(docs.map((d) => String(d.donor)))];
    const profiles = await DonorProfile.find({ user: { $in: donorIds } }).select('user donorType').lean();
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const donations = docs.map((d) =>
      publicDonation({ ...d, donorType: profileMap.get(String(d.donor))?.donorType || null })
    );

    return ok({
      donations,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      filters: { ...applied, sort },
    });
  } catch (error) {
    return handleError(error);
  }
}

// Donor creates a donation (published or draft).
export async function POST(req) {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'donation-create', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = donationSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const config = await getPlatformConfig();
    if (data.quantity > config.maxDonationQuantity) {
      return fail(`Quantity exceeds the platform maximum of ${config.maxDonationQuantity}.`, 422, {
        fields: { quantity: `Maximum quantity is ${config.maxDonationQuantity}.` },
      });
    }
    const area = AREA_MAP[data.pickupArea];
    const lat = data.lat ?? area?.lat ?? null;
    const lng = data.lng ?? area?.lng ?? null;
    const publish = data.action !== 'draft';

    const donation = await Donation.create({
      donor: auth.user.id,
      title: data.title,
      category: data.category,
      description: data.description,
      descriptionAiGenerated: !!data.descriptionAiGenerated,
      quantity: data.quantity,
      quantityUnit: data.quantityUnit,
      quantityRemaining: data.quantity,
      preparationAt: data.preparationAt,
      pickupWindowStart: data.pickupWindowStart,
      pickupWindowEnd: data.pickupWindowEnd,
      storageConditions: data.storageConditions,
      imageUrl: data.imageUrl || '',
      pickupAddress: data.pickupAddress,
      pickupArea: data.pickupArea,
      lat,
      lng,
      location: lat != null && lng != null ? { type: 'Point', coordinates: [lng, lat] } : undefined,
      specialInstructions: data.specialInstructions || '',
      allergens: data.allergens || [],
      packaging: data.packaging || '',
      preparedAt: data.preparedAt || data.preparationAt,
      handlingInstructions: data.handlingInstructions || '',
      qualityNotes: data.qualityNotes || '',
      safetyAcknowledged: true,
      status: publish ? 'available' : 'draft',
      statusHistory: [statusHistoryEntry(null, publish ? 'available' : 'draft', auth.user, publish ? 'Published' : 'Draft saved')],
      publishedAt: publish ? new Date() : null,
    });

    await logActivity({
      actor: auth.user,
      action: publish ? 'donation.publish' : 'donation.draft',
      entityType: 'Donation',
      entityId: donation._id,
      description: `${publish ? 'Published' : 'Saved draft'} donation "${donation.title}"`,
      meta: { category: donation.category, quantity: donation.quantity, unit: donation.quantityUnit, area: donation.pickupArea },
      req,
    });

    if (publish) {
      await notifyAdmins({
        type: NOTIFICATION_TYPES.SYSTEM,
        title: 'New donation published',
        message: `${auth.user.name} published "${donation.title}" in ${donation.pickupArea}.`,
        link: '/admin/donations',
      });
    }

    return ok({ donation: publicDonation(donation), message: publish ? 'Your donation is live and visible to verified organizations.' : 'Draft saved.' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
