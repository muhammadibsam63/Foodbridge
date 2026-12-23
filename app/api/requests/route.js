import { connectDB } from '@/lib/mongodb';
import DonationRequest from '@/models/DonationRequest';
import Donation from '@/models/Donation';
import WelfareOrganization from '@/models/WelfareOrganization';
import PickupVerification from '@/models/PickupVerification';
import DonorProfile from '@/models/DonorProfile';
import User from '@/models/User';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { REQUEST_STATUSES } from '@/lib/constants';
import { expireStaleDonations, expirePickupCodes } from '@/lib/lifecycle';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

// Role-scoped request list. Private pickup addresses are only shared after a request is accepted.
export async function GET(req) {
  const auth = await requireUser(['donor','welfare','admin']);
  if (auth.response) return auth.response;
  const { user } = auth;

  try {
    await connectDB();
    await expireStaleDonations();
    await expirePickupCodes();

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 10, maxLimit: 50 });
    const status = searchParams.get('status');
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (user.role === 'donor') query.donor = user.id;
    else if (user.role === 'welfare') query.organization = user.id;
    if (status && REQUEST_STATUSES.includes(status)) query.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const matchingDonations = await Donation.find({ $or: [{ title: rx }, { pickupArea: rx }] }).select('_id').lean();
      query.$or = [
        { organizationName: rx },
        { pickupContactName: rx },
        { donation: { $in: matchingDonations.map((d) => d._id) } },
      ];
    }

    const [docs, total] = await Promise.all([
      DonationRequest.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      DonationRequest.countDocuments(query),
    ]);

    const donationIds = docs.map((d) => d.donation);
    const orgIds = [...new Set(docs.map((d) => String(d.organization)))];
    const requestIds = docs.map((d) => d._id);

    const [donations, orgs, verifications] = await Promise.all([
      Donation.find({ _id: { $in: donationIds } }).lean(),
      WelfareOrganization.find({ user: { $in: orgIds } }).lean(),
      PickupVerification.find({ request: { $in: requestIds } }).select('request status expiresAt usedAt').lean(),
    ]);

    const donationMap = new Map(donations.map((d) => [String(d._id), d]));
    const orgMap = new Map(orgs.map((o) => [String(o.user), o]));
    const verificationMap = new Map(verifications.map((v) => [String(v.request), v]));

    let donorProfileMap = new Map();
    let donorNameMap = new Map();
    if (user.role === 'welfare' || user.role === 'admin') {
      const donorIds = [...new Set(donations.map((d) => String(d.donor)))];
      const [profiles, donorUsers] = await Promise.all([
        DonorProfile.find({ user: { $in: donorIds } }).select('user phone donorType').lean(),
        User.find({ _id: { $in: donorIds } }).select('name').lean(),
      ]);
      donorProfileMap = new Map(profiles.map((p) => [String(p.user), p]));
      donorNameMap = new Map(donorUsers.map((u) => [String(u._id), u.name]));
    }

    const shaped = docs.map((r) => {
      const donation = donationMap.get(String(r.donation));
      const org = orgMap.get(String(r.organization));
      const verification = verificationMap.get(String(r._id));
      const isStaff = user.role === 'admin';
      const isDonor = user.role === 'donor';
      const isWelfare = user.role === 'welfare';
      const acceptedForThisOrg = isWelfare && ['approved', 'completed'].includes(r.status);

      const donationView = donation
        ? {
            _id: String(donation._id),
            title: donation.title,
            category: donation.category,
            imageUrl: donation.imageUrl || '',
            quantity: donation.quantity,
            quantityRemaining: donation.quantityRemaining,
            quantityUnit: donation.quantityUnit,
            pickupArea: donation.pickupArea,
            pickupWindowStart: donation.pickupWindowStart,
            pickupWindowEnd: donation.pickupWindowEnd,
            status: donation.status,
            storageConditions: donation.storageConditions,
            specialInstructions: donation.specialInstructions || '',
            pickupAddress: isStaff || acceptedForThisOrg ? donation.pickupAddress : undefined,
            lat: isStaff || acceptedForThisOrg ? donation.lat : undefined,
            lng: isStaff || acceptedForThisOrg ? donation.lng : undefined,
            donorName: (isWelfare && acceptedForThisOrg) || isStaff ? donorNameMap.get(String(donation.donor)) || undefined : undefined,
          }
        : null;

      const orgView = org
        ? {
            orgName: org.orgName,
            area: org.area,
            capacityPerDay: org.capacityPerDay,
            foodTypes: org.foodTypes,
            verificationStatus: org.verificationStatus,
          }
        : r.organizationName
          ? { orgName: r.organizationName, area: '', capacityPerDay: null, foodTypes: [], verificationStatus: 'pending' }
          : null;

      const donorProfile = donation ? donorProfileMap.get(String(donation.donor)) : null;

      return serialize({
        _id: r._id,
        status: r.status,
        requestedQuantity: r.requestedQuantity,
        collectionNotes: r.collectionNotes || '',
        pickupContactName: r.pickupContactName,
        pickupContactPhone: isStaff || (isDonor && ['approved','completed'].includes(r.status)) || (isWelfare && ['approved','completed'].includes(r.status)) ? r.pickupContactPhone : undefined,
        vehicleType: r.vehicleType || '',
        donorResponseNote: r.donorResponseNote || '',
        distributionNotes: r.distributionNotes || '',
        distributedCount: r.distributedCount ?? null,
        createdAt: r.createdAt,
        respondedAt: r.respondedAt,
        readyAt: r.readyAt,
        pickedUpAt: r.pickedUpAt,
        completedAt: r.completedAt,
        donation: donationView,
        organization: orgView,
        verification: verification
          ? { status: verification.status, expiresAt: verification.expiresAt, usedAt: verification.usedAt }
          : null,
        donorContact: isWelfare && acceptedForThisOrg ? { name: donation?.donorName || null, phone: donorProfile?.phone || null } : undefined,
      });
    });

    return ok({ requests: shaped, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return handleError(error);
  }
}
