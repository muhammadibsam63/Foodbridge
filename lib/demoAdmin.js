import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import DonorProfile from '../models/DonorProfile.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';

// Production policy (owner decision 2026-12-22): no public demo accounts.
// Demo donor/welfare accounts are only synced when DEMO_ACCOUNTS_ENABLED=true
// outside production (dev/test), using DEMO_* env vars — no credential
// fallbacks exist in source. In production the known demo donor/welfare
// accounts are suspended (records preserved) and only the real admin account
// is ensured from DEMO_ADMIN_* env vars, without force-resetting its
// password. Runs once per server process after the first DB connection;
// failures are non-fatal so a seeding hiccup can never take the site down.
const DEMO_ACCOUNTS = [
  {
    role: 'admin',
    name: 'FoodBridge Admin',
    emailEnv: 'DEMO_ADMIN_EMAIL',
    passwordEnv: 'DEMO_ADMIN_PASSWORD',
    legacyEmails: ['admin@foodbridge.local'],
  },
  {
    role: 'donor',
    name: 'Shahzain',
    legacyNames: ['Sadia Rahman', 'Ayesha Khan'],
    emailEnv: 'DEMO_DONOR_EMAIL',
    passwordEnv: 'DEMO_DONOR_PASSWORD',
    legacyEmails: ['donor@foodbridge.pk', 'donor@foodbridge.local', 'donor@gmail.com'],
  },
  {
    role: 'welfare',
    name: 'Muhammad Ali',
    legacyNames: ['Fatima Siddiqui'],
    emailEnv: 'DEMO_WELFARE_EMAIL',
    passwordEnv: 'DEMO_WELFARE_PASSWORD',
    legacyEmails: ['org@foodbridge.pk', 'welfare@foodbridge.local'],
  },
];

let ensurePromise = null;

async function removeLegacyAccount(legacy, replacement) {
  // Preserve demo data integrity: move the legacy demo account's donations
  // and requests to the replacement demo account, then remove only the
  // legacy demo user and its profile/organization records.
  await Donation.updateMany({ donor: legacy._id }, { $set: { donor: replacement._id } });
  await DonationRequest.updateMany({ donor: legacy._id }, { $set: { donor: replacement._id } });
  const legacyRequests = await DonationRequest.find({ organization: legacy._id }).select('_id donation');
  for (const request of legacyRequests) {
    const duplicate = await DonationRequest.exists({
      donation: request.donation,
      organization: replacement._id,
      _id: { $ne: request._id },
    });
    if (duplicate) {
      await DonationRequest.deleteOne({ _id: request._id });
    } else {
      await DonationRequest.updateOne({ _id: request._id }, { $set: { organization: replacement._id } });
    }
  }
  await DonorProfile.deleteOne({ user: legacy._id });
  await WelfareOrganization.deleteOne({ user: legacy._id });
  await User.deleteOne({ _id: legacy._id });
}

async function syncDemoAccount(account, { resetPassword = true } = {}) {
  const email = (process.env[account.emailEnv] || '').trim().toLowerCase();
  const password = process.env[account.passwordEnv] || '';
  if (!email || !password) return null;
  const legacyEmails = account.legacyEmails.filter((legacy) => legacy !== email);

  let user = await User.findOne({ email }).select('+passwordHash');
  if (!user && legacyEmails.length) {
    // Rename the previous demo account in place so its donations, requests
    // and profile/organization records stay attached to the demo login.
    user = await User.findOne({ email: { $in: legacyEmails } }).select('+passwordHash');
    if (user) user.email = email;
  }
  if (!user) {
    user = await User.create({
      name: account.name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: account.role,
      status: 'active',
      emailVerified: true,
    });
  } else {
    let dirty = user.isModified('email');
    if (account.legacyNames?.includes(user.name) && user.name !== account.name) {
      user.name = account.name;
      dirty = true;
    }
    if (user.role !== account.role) {
      user.role = account.role;
      dirty = true;
    }
    if (user.status !== 'active') {
      user.status = 'active';
      user.suspendedReason = '';
      user.suspendedAt = null;
      dirty = true;
    }
    if (!user.emailVerified) {
      user.emailVerified = true;
      dirty = true;
    }
    const matches = resetPassword ? await bcrypt.compare(password, user.passwordHash) : true;
    if (!matches) {
      user.passwordHash = await bcrypt.hash(password, 12);
      user.passwordChangedAt = new Date();
      dirty = true;
    }
    if (dirty) await user.save();
  }

  // Remove any remaining replaced demo accounts so only the configured
  // demo login works for this role.
  for (const legacyEmail of legacyEmails) {
    const legacy = await User.findOne({ email: legacyEmail });
    if (legacy && String(legacy._id) !== String(user._id)) {
      await removeLegacyAccount(legacy, user);
    }
  }
  return user;
}

async function ensureDemoProfiles(users) {
  const donor = users.donor;
  if (donor) {
    const profile = await DonorProfile.findOne({ user: donor._id });
    if (profile && !profile.phone) {
      profile.phone = '03001112223';
      await profile.save();
    }
    if (!profile) {
      await DonorProfile.create({
        user: donor._id,
        donorType: 'Restaurant',
        phone: '03001112223',
        address: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
        area: 'Clifton',
        city: 'Karachi',
        lat: 24.8138,
        lng: 67.03,
        bio: 'Sample demo donor profile. A family-run restaurant in Clifton that packs surplus food from catering orders.',
      });
    }
  }

  const welfare = users.welfare;
  if (welfare) {
    const organization = await WelfareOrganization.findOne({ user: welfare._id });
    if (!organization) {
      await WelfareOrganization.create({
        user: welfare._id,
        orgName: 'Al-Noor Community Kitchen',
        regNumber: 'KHI-WO-1001 (sample)',
        contactPerson: 'Muhammad Ali',
        phone: '03001234567',
        description:
          'Sample organization profile for the FoodBridge demo. Al-Noor Community Kitchen is a fictional community kitchen in Clifton that serves daily meals and collects surplus food from local restaurants, bakeries and households.',
        address: 'Sample address: Community Hall, Block 2, Clifton, Karachi',
        area: 'Clifton',
        city: 'Karachi',
        lat: 24.8138,
        lng: 67.03,
        capacityPerDay: 250,
        foodTypes: ['cooked_meals', 'bakery', 'fresh_produce', 'fruits', 'packaged_groceries', 'dry_rations'],
        vehicleType: 'Van / Pickup',
        verificationStatus: 'approved',
        verificationNote: 'Approved demo organization.',
        reviewedAt: new Date(),
      });
    } else {
      let orgDirty = false;
      if (['Fatima Siddiqui', 'Welfare Organization'].includes(organization.contactPerson)) {
        organization.contactPerson = 'Muhammad Ali';
        orgDirty = true;
      }
      if (organization.verificationStatus !== 'approved') {
        organization.verificationStatus = 'approved';
        organization.verificationNote = 'Approved demo organization.';
        organization.reviewedAt = new Date();
        orgDirty = true;
      }
      if (orgDirty) await organization.save();
    }
  }
}

const DEMO_USER_EMAILS = [
  'donar@gmail.com',
  'donor@gmail.com',
  'donor@foodbridge.pk',
  'donor@foodbridge.local',
  'welfareorganization@gmail.com',
  'org@foodbridge.pk',
  'welfare@foodbridge.local',
];

async function disableDemoUsers() {
  // Suspend (never delete) the known demo donor/welfare accounts so their
  // donations, requests and profiles stay intact for records/audit.
  await User.updateMany(
    { email: { $in: DEMO_USER_EMAILS }, role: { $in: ['donor', 'welfare'] }, status: 'active' },
    { $set: { status: 'suspended', suspendedReason: 'Demo account disabled for production.', suspendedAt: new Date() } }
  );
}

async function syncDemoAccounts() {
  const demoEnabled =
    process.env.DEMO_ACCOUNTS_ENABLED === 'true' && process.env.NODE_ENV !== 'production';

  if (!demoEnabled) {
    await disableDemoUsers();
    const admin = DEMO_ACCOUNTS.find((account) => account.role === 'admin');
    if (admin) await syncDemoAccount(admin, { resetPassword: false });
    return;
  }

  const users = {};
  for (const account of DEMO_ACCOUNTS) {
    users[account.role] = await syncDemoAccount(account);
  }
  await ensureDemoProfiles(users);
}

export function ensureDemoAccounts() {
  if (!ensurePromise) {
    ensurePromise = syncDemoAccounts().catch((error) => {
      ensurePromise = null;
      console.error('ensureDemoAccounts failed:', error?.message || error);
    });
  }
  return ensurePromise;
}

// Backwards-compatible name used by lib/mongodb.js.
export const ensureDemoAdmin = ensureDemoAccounts;
