import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, fail, handleError } from '@/lib/api';
import { toCsv } from '@/lib/csv';
import { logActivity } from '@/lib/activity';
import { categoryLabel, STORAGE_MAP, unitLabel } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d) => (d ? new Date(d).toISOString() : '');

export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'donations';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    if (!['donations', 'organizations', 'requests', 'users'].includes(type)) return fail('Unknown report type.', 404);
    if (from && !DATE_RE.test(from)) return fail('Invalid "from" date. Use YYYY-MM-DD.', 422);
    if (to && !DATE_RE.test(to)) return fail('Invalid "to" date. Use YYYY-MM-DD.', 422);
    if (from && to && from > to) return fail('The start date must be before or equal to the end date.', 422);

    const range = {};
    if (from) range.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setUTCHours(23, 59, 59, 999);
      range.$lte = end;
    }
    const createdMatch = Object.keys(range).length ? { createdAt: range } : {};

    await connectDB();
    let csv = '';

    if (type === 'donations') {
      const donations = await Donation.find(createdMatch).sort({ createdAt: -1 }).limit(5000).lean();
      const ids = [...new Set([...donations.map((d) => String(d.donor)), ...donations.filter((d) => d.acceptedOrganization).map((d) => String(d.acceptedOrganization))])];
      const users = await User.find({ _id: { $in: ids } }).select('name email').lean();
      const userMap = new Map(users.map((u) => [String(u._id), u]));
      csv = toCsv(donations, [
        { header: 'Donation ID', value: (d) => String(d._id) },
        { header: 'Title', value: (d) => d.title },
        { header: 'Category', value: (d) => categoryLabel(d.category) },
        { header: 'Status', value: (d) => d.status },
        { header: 'Quantity', value: (d) => d.quantity },
        { header: 'Unit', value: (d) => unitLabel(d.quantityUnit) },
        { header: 'Storage', value: (d) => STORAGE_MAP[d.storageConditions] || d.storageConditions },
        { header: 'Pickup Area', value: (d) => d.pickupArea },
        { header: 'Preparation Time', value: (d) => iso(d.preparationAt) },
        { header: 'Pickup Window Start', value: (d) => iso(d.pickupWindowStart) },
        { header: 'Pickup Window End', value: (d) => iso(d.pickupWindowEnd) },
        { header: 'Donor', value: (d) => userMap.get(String(d.donor))?.name || '' },
        { header: 'Donor Email', value: (d) => userMap.get(String(d.donor))?.email || '' },
        { header: 'Accepted By', value: (d) => (d.acceptedOrganization ? userMap.get(String(d.acceptedOrganization))?.name || '' : '') },
        { header: 'Created At', value: (d) => iso(d.createdAt) },
        { header: 'Accepted At', value: (d) => iso(d.acceptedAt) },
        { header: 'Picked Up At', value: (d) => iso(d.pickedUpAt) },
        { header: 'Completed At', value: (d) => iso(d.completedAt) },
        { header: 'Cancelled At', value: (d) => iso(d.cancelledAt) },
        { header: 'Expired At', value: (d) => iso(d.expiredAt) },
      ]);
    } else if (type === 'organizations') {
      const orgs = await WelfareOrganization.find(createdMatch).sort({ createdAt: -1 }).limit(5000).populate('user', 'name email status').lean();
      const completed = await DonationRequest.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$organization', count: { $sum: 1 } } },
      ]);
      const completedMap = new Map(completed.map((c) => [String(c._id), c.count]));
      csv = toCsv(orgs, [
        { header: 'Organization ID', value: (o) => String(o._id) },
        { header: 'Organization Name', value: (o) => o.orgName },
        { header: 'Registration Number', value: (o) => o.regNumber },
        { header: 'Contact Person', value: (o) => o.contactPerson },
        { header: 'Phone', value: (o) => o.phone },
        { header: 'Account Email', value: (o) => o.user?.email || '' },
        { header: 'Area', value: (o) => o.area },
        { header: 'Capacity Per Day (meals)', value: (o) => o.capacityPerDay },
        { header: 'Verification Status', value: (o) => o.verificationStatus },
        { header: 'Verification Note', value: (o) => o.verificationNote || '' },
        { header: 'Completed Pickups', value: (o) => completedMap.get(String(o.user?._id)) || 0 },
        { header: 'Submitted At', value: (o) => iso(o.submittedAt || o.createdAt) },
        { header: 'Reviewed At', value: (o) => iso(o.reviewedAt) },
      ]);
    } else if (type === 'requests') {
      const requests = await DonationRequest.find(createdMatch).sort({ createdAt: -1 }).limit(5000).populate('donation', 'title category pickupArea').lean();
      const orgs = await WelfareOrganization.find({ user: { $in: requests.map((r) => r.organization) } }).select('user orgName area').lean();
      const orgMap = new Map(orgs.map((o) => [String(o.user), o]));
      csv = toCsv(requests, [
        { header: 'Request ID', value: (r) => String(r._id) },
        { header: 'Donation', value: (r) => r.donation?.title || '' },
        { header: 'Category', value: (r) => categoryLabel(r.donation?.category || 'other') },
        { header: 'Pickup Area', value: (r) => r.donation?.pickupArea || '' },
        { header: 'Organization', value: (r) => orgMap.get(String(r.organization))?.orgName || r.organizationName || '' },
        { header: 'Organization Area', value: (r) => orgMap.get(String(r.organization))?.area || '' },
        { header: 'Requested Quantity', value: (r) => r.requestedQuantity },
        { header: 'Status', value: (r) => r.status },
        { header: 'Contact Person', value: (r) => r.pickupContactName },
        { header: 'Contact Phone', value: (r) => r.pickupContactPhone },
        { header: 'Created At', value: (r) => iso(r.createdAt) },
        { header: 'Responded At', value: (r) => iso(r.respondedAt) },
        { header: 'Ready At', value: (r) => iso(r.readyAt) },
        { header: 'Picked Up At', value: (r) => iso(r.pickedUpAt) },
        { header: 'Completed At', value: (r) => iso(r.completedAt) },
        { header: 'Response Note', value: (r) => r.donorResponseNote || '' },
      ]);
    } else {
      const role = searchParams.get('role') || '';
      const query = { ...createdMatch };
      if (['donor', 'welfare', 'admin'].includes(role)) query.role = role;
      const users = await User.find(query).sort({ createdAt: -1 }).limit(5000).lean();
      csv = toCsv(users, [
        { header: 'User ID', value: (u) => String(u._id) },
        { header: 'Name', value: (u) => u.name },
        { header: 'Email', value: (u) => u.email },
        { header: 'Role', value: (u) => u.role },
        { header: 'Status', value: (u) => u.status },
        { header: 'Email Verified', value: (u) => (u.emailVerified ? 'yes' : 'no') },
        { header: 'Suspended Reason', value: (u) => u.suspendedReason || '' },
        { header: 'Created At', value: (u) => iso(u.createdAt) },
        { header: 'Last Login', value: (u) => iso(u.lastLoginAt) },
      ]);
    }

    await logActivity({
      actor: auth.user,
      action: 'report.export',
      entityType: 'Report',
      entityId: type,
      description: `Exported ${type} report${from || to ? ` (${from || 'start'} to ${to || 'now'})` : ''}`,
      meta: { type, from: from || null, to: to || null },
      req,
    });

    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="foodbridge-${type}-${stamp}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
