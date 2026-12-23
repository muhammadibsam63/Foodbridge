// FOODBRIDGE — read-only lifecycle reconciliation audit (CLI twin of
// GET /api/admin/reconciliation). Never writes to the database.
// Usage: node --env-file-if-exists=.env.local scripts/audit-reconciliation.mjs [--json]
// Exit code: 0 = no critical/high issues, 2 = critical/high issues found,
// 1 = could not run (e.g. MONGODB_URI missing).

import mongoose from 'mongoose';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import User from '../models/User.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import { detectLifecycleInconsistencies } from '../lib/lifecycle.js';

const asJson = process.argv.includes('--json');
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set. Run with --env-file-if-exists=.env.local or set it in the environment.');
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
try {
  const [donations, requests, pickups, users, organizations] = await Promise.all([
    Donation.find().select('title donor status quantity quantityRemaining pickupWindowEnd acceptedRequest acceptedOrganization').lean(),
    DonationRequest.find().select('donation donor organization requestedQuantity status').lean(),
    PickupVerification.find().select('donation request donor organization status expiresAt usedAt').lean(),
    User.find().select('role').lean(),
    WelfareOrganization.find().select('user orgName verificationStatus').lean(),
  ]);
  const report = detectLifecycleInconsistencies({ donations, requests, pickups, users, organizations });
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Scanned: ${JSON.stringify(report.scanned)}`);
    console.log(`Issues: ${report.summary.total} ${JSON.stringify(report.summary.bySeverity)}`);
    for (const issue of report.issues) {
      console.log(`[${issue.severity}] ${issue.code} ${issue.entityType} ${issue.entityId}: ${issue.message}`);
    }
    if (report.healthy) console.log('No lifecycle inconsistencies found.');
  }
  process.exit(report.summary.bySeverity.critical + report.summary.bySeverity.high > 0 ? 2 : 0);
} finally {
  await mongoose.disconnect();
}
