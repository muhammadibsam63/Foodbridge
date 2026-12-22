// FOODBRIDGE — database connectivity and content check.
// Usage: npm run db:check

import mongoose from 'mongoose';
import { connectDB } from '../lib/mongodb.js';
import User from '../models/User.js';
import DonorProfile from '../models/DonorProfile.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import Setting from '../models/Setting.js';

async function main() {
  await connectDB();
  const admin = mongoose.connection.db.admin();
  const ping = await admin.ping();
  console.log('MongoDB ping:', ping.ok === 1 ? 'OK' : 'FAILED');
  console.log('Database:', mongoose.connection.name, 'at', mongoose.connection.host);

  const counts = await Promise.all([
    User.countDocuments(),
    DonorProfile.countDocuments(),
    WelfareOrganization.countDocuments(),
    Donation.countDocuments(),
    DonationRequest.countDocuments(),
    PickupVerification.countDocuments(),
    Notification.countDocuments(),
    ActivityLog.countDocuments(),
    Setting.countDocuments(),
  ]);

  const labels = ['users', 'donor profiles', 'organizations', 'donations', 'requests', 'pickup verifications', 'notifications', 'activity logs', 'settings'];
  console.log('\nCollection counts:');
  labels.forEach((label, i) => console.log(`  ${label}: ${counts[i]}`));

  const roles = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  console.log('\nUsers by role:', roles.map((r) => `${r._id}=${r.count}`).join(', ') || 'none');

  const orgs = await WelfareOrganization.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]);
  console.log('Organizations by verification:', orgs.map((o) => `${o._id}=${o.count}`).join(', ') || 'none');

  const donations = await Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  console.log('Donations by status:', donations.map((d) => `${d._id}=${d.count}`).join(', ') || 'none');

  if (counts[0] === 0) console.log('\nDatabase is empty. Run "npm run seed" to load clearly-labelled sample demo data.');
}

main()
  .catch((error) => {
    console.error('\nDatabase check failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
