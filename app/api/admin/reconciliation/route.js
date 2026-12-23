import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, handleError } from '@/lib/api';
import { detectLifecycleInconsistencies } from '@/lib/lifecycle';

export const dynamic = 'force-dynamic';

// Admin-only, strictly read-only reconciliation report. It deliberately does
// NOT run expireStaleDonations() or any repair: it reports lifecycle
// inconsistencies (orphans, duplicate reservations, quantity mismatches,
// pickup/request mismatches) with severity so an admin can decide.
// ?limit caps returned issues (default 200, max 1000); summary counts are
// always over the full scan.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(1000, Math.max(1, parseInt(searchParams.get('limit') || '200', 10) || 200));

    const [donations, requests, pickups, users, organizations] = await Promise.all([
      Donation.find().select('title donor status quantity quantityRemaining pickupWindowEnd acceptedRequest acceptedOrganization').lean(),
      DonationRequest.find().select('donation donor organization requestedQuantity status').lean(),
      // code/token are select:false in the schema and never requested here.
      PickupVerification.find().select('donation request donor organization status expiresAt usedAt').lean(),
      User.find().select('role').lean(),
      WelfareOrganization.find().select('user orgName verificationStatus').lean(),
    ]);

    const report = detectLifecycleInconsistencies({ donations, requests, pickups, users, organizations });
    return ok({ ...report, issues: report.issues.slice(0, limit), issuesReturned: Math.min(limit, report.issues.length) });
  } catch (error) {
    return handleError(error);
  }
}
