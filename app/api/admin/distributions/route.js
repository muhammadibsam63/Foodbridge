import { connectDB } from '@/lib/mongodb';
import Distribution from '@/models/Distribution';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';

export const dynamic = 'force-dynamic';

// Admin-only list of every distribution event recorded by welfare
// organizations. Supports ?q= (donation title, organization name, location,
// area, method, notes, recorder name) and ?page=&limit= pagination
// (default 20, max 100 — the admin page asks for limit=100).
//
// Response shape is what app/admin/distributions/page.jsx +
// components/volunteer/ops.jsx normalizeDistribution() consume:
//   { distributions: [...], summary, pagination }
// Each record carries the donation title/org name plus receivedQuantity
// (accepted request quantity), remainingQuantity (received minus ALL events
// for that donation+organization) and isPartial (remaining > 0), so the
// page's Partial / Fully distributed tabs and progress bar are truthful.
// summary totals are computed over the filtered set, not just this page;
// totalDistributed sums quantities across units, so distributedByUnit is
// included for an honest per-unit breakdown.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const [donations, orgs, recorders] = await Promise.all([
        Donation.find({ title: rx }).select('_id').lean(),
        WelfareOrganization.find({ orgName: rx }).select('user').lean(),
        User.find({ name: rx }).select('_id').lean(),
      ]);
      query.$or = [
        { location: rx },
        { area: rx },
        { method: rx },
        { notes: rx },
        { donation: { $in: donations.map((d) => d._id) } },
        { organization: { $in: orgs.map((o) => o.user) } },
        { recordedBy: { $in: recorders.map((u) => u._id) } },
      ];
    }

    const [events, total, summaryRows, byUnitRows, orgRows] = await Promise.all([
      Distribution.find(query).sort({ distributedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      Distribution.countDocuments(query),
      Distribution.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            events: { $sum: 1 },
            totalDistributed: { $sum: '$quantityDistributed' },
            totalBeneficiaries: { $sum: '$beneficiaries' },
          },
        },
      ]),
      Distribution.aggregate([
        { $match: query },
        { $group: { _id: '$quantityUnit', quantity: { $sum: '$quantityDistributed' } } },
        { $sort: { _id: 1 } },
      ]),
      Distribution.aggregate([
        { $match: query },
        { $group: { _id: '$organization' } },
        { $group: { _id: null, organizations: { $sum: 1 } } },
      ]),
    ]);

    const donationIds = [...new Set(events.map((d) => String(d.donation)))];
    const requestIds = [...new Set(events.map((d) => String(d.request)))];
    const orgIds = [...new Set(events.map((d) => String(d.organization)))];
    const recorderIds = [...new Set(events.map((d) => String(d.recordedBy)))];
    const pairs = [...new Map(events.map((d) => [`${d.donation}:${d.organization}`, d])).values()];

    const [donations, requests, orgProfiles, recorders, pairTotals] = await Promise.all([
      Donation.find({ _id: { $in: donationIds } })
        .select('title category imageUrl quantity quantityUnit status pickupArea')
        .lean(),
      DonationRequest.find({ _id: { $in: requestIds } })
        .select('requestedQuantity organizationName status')
        .lean(),
      WelfareOrganization.find({ user: { $in: orgIds } }).select('user orgName area').lean(),
      User.find({ _id: { $in: [...new Set([...recorderIds, ...orgIds])] } }).select('name').lean(),
      pairs.length
        ? Distribution.aggregate([
            {
              $match: {
                $or: pairs.map((d) => ({ donation: d.donation, organization: d.organization })),
              },
            },
            {
              $group: {
                _id: { donation: '$donation', organization: '$organization' },
                distributedQuantity: { $sum: '$quantityDistributed' },
                events: { $sum: 1 },
              },
            },
          ])
        : [],
    ]);

    const donationMap = new Map(donations.map((d) => [String(d._id), d]));
    const requestMap = new Map(requests.map((r) => [String(r._id), r]));
    const orgMap = new Map(orgProfiles.map((o) => [String(o.user), o]));
    const userMap = new Map(recorders.map((u) => [String(u._id), u]));
    const pairMap = new Map(
      pairTotals.map((row) => [`${row._id.donation}:${row._id.organization}`, row])
    );

    const distributions = events.map((d) => {
      const donation = donationMap.get(String(d.donation)) || null;
      const request = requestMap.get(String(d.request)) || null;
      const org = orgMap.get(String(d.organization)) || null;
      const orgName = org?.orgName || request?.organizationName || userMap.get(String(d.organization))?.name || '';
      const receivedQuantity = request?.requestedQuantity ?? null;
      const pair = pairMap.get(`${d.donation}:${d.organization}`);
      const totalDistributedForDonation = pair?.distributedQuantity ?? d.quantityDistributed;
      const remainingQuantity =
        receivedQuantity != null ? Math.max(0, receivedQuantity - totalDistributedForDonation) : null;
      return {
        id: String(d._id),
        _id: String(d._id),
        donationId: String(d.donation),
        donationTitle: donation?.title || '',
        donation: donation
          ? {
              id: String(donation._id),
              _id: String(donation._id),
              title: donation.title,
              category: donation.category,
              imageUrl: donation.imageUrl || '',
              quantity: donation.quantity,
              quantityUnit: donation.quantityUnit,
              status: donation.status,
              pickupArea: donation.pickupArea || '',
            }
          : null,
        requestId: String(d.request),
        organizationId: String(d.organization),
        organizationName: orgName,
        orgName,
        organization: { id: String(d.organization), orgName, area: org?.area || '' },
        quantityDistributed: d.quantityDistributed,
        quantity: d.quantityDistributed,
        quantityUnit: d.quantityUnit,
        receivedQuantity,
        totalQuantity: receivedQuantity,
        totalDistributedForDonation,
        remainingQuantity,
        isPartial: remainingQuantity != null && remainingQuantity > 0,
        beneficiaries: d.beneficiaries,
        location: d.location,
        area: d.area || '',
        method: d.method,
        notes: d.notes || '',
        evidenceUrl: d.evidenceUrl || '',
        recordedBy: String(d.recordedBy),
        recordedByName: userMap.get(String(d.recordedBy))?.name || '',
        distributedAt: d.distributedAt,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      };
    });

    const totals = summaryRows[0] || { events: 0, totalDistributed: 0, totalBeneficiaries: 0 };
    return ok({
      distributions,
      summary: {
        events: totals.events,
        totalDistributed: totals.totalDistributed,
        distributedQuantity: totals.totalDistributed,
        distributedByUnit: byUnitRows.map((row) => ({ unit: row._id, quantity: row.quantity })),
        totalBeneficiaries: totals.totalBeneficiaries,
        beneficiaries: totals.totalBeneficiaries,
        organizations: orgRows[0]?.organizations || 0,
      },
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
