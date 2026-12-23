// Demo seed engine — shared by scripts/seed-demo.mjs and
// app/api/admin/demo/route.js. Server only.
//
// Safety model (all three must hold before anything is written):
//   1. DEMO_MODE=true (server-only flag; NEXT_PUBLIC_DEMO_MODE is not enough)
//   2. DEMO_MONGODB_URI database name contains "demo"
//   3. The live mongoose connection's database name contains "demo"
// Guard 3 means even a mis-wired caller that connected to production cannot
// seed/reset through this module. Reset/seed only ever delete records
// tagged demo:true.
//
// Seeding is idempotent: users upsert by email, donations by title+demo,
// profiles/organizations by user, requests by donation+organization,
// pickups by donation, assignments by request+volunteer. Append-only demo
// records (distributions, notifications, activity logs) are replaced as a
// set. Re-running therefore refreshes relative dates and keeps counts
// stable instead of duplicating the dataset.

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import DonorProfile from '../models/DonorProfile.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import VolunteerProfile from '../models/VolunteerProfile.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import VolunteerAssignment from '../models/VolunteerAssignment.js';
import Distribution from '../models/Distribution.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { assertDemoDatabase, isDemoDbName, isServerDemoMode } from './demoMode.js';
import { buildDemoDataset, demoDatasetCounts, DEMO_PRIMARY_ACCOUNTS } from './demoDataset.js';
// Single source of truth for the shared demo-only password shown on the
// demo login cards (NEXT_PUBLIC_DEMO_PASSWORD or its documented fallback).
import { DEMO_PASSWORD } from '../components/demo/demoAccounts.js';

export const DEMO_MODELS = [
  ['users', User],
  ['donorProfiles', DonorProfile],
  ['organizations', WelfareOrganization],
  ['volunteerProfiles', VolunteerProfile],
  ['donations', Donation],
  ['requests', DonationRequest],
  ['pickups', PickupVerification],
  ['assignments', VolunteerAssignment],
  ['distributions', Distribution],
  ['notifications', Notification],
  ['activityLogs', ActivityLog],
];

export function assertDemoSeedAllowed(env = process.env) {
  if (!isServerDemoMode()) {
    throw new Error(
      'Refusing demo seed/reset: DEMO_MODE is not "true". Demo data may only be seeded in a dedicated demo environment.'
    );
  }
  return assertDemoDatabase(env.DEMO_MONGODB_URI);
}

function assertConnectedToDemoDb() {
  const dbName = mongoose.connection?.name || '';
  if (mongoose.connection.readyState !== 1 || !isDemoDbName(dbName)) {
    throw new Error(
      `Refusing demo seed/reset: connected database "${dbName || '(not connected)'}" is not a demo database.`
    );
  }
  return dbName;
}

export async function getDemoCounts() {
  const entries = await Promise.all(
    DEMO_MODELS.map(async ([key, Model]) => [key, await Model.countDocuments({ demo: true })])
  );
  return Object.fromEntries(entries);
}

export async function getDemoStatus() {
  const demoMode = isServerDemoMode();
  if (!demoMode) return { demoMode: false, database: null, counts: null };
  const database = assertDemoSeedAllowed();
  assertConnectedToDemoDb();
  return { demoMode: true, database, counts: await getDemoCounts() };
}

// Deletes ONLY demo-tagged records. Safe to call repeatedly.
export async function resetDemoData() {
  assertDemoSeedAllowed();
  const database = assertConnectedToDemoDb();
  const deleted = {};
  // Reverse dependency order (not strictly required without FK constraints,
  // but keeps intermediate states sane if interrupted).
  for (const [key, Model] of [...DEMO_MODELS].reverse()) {
    const result = await Model.deleteMany({ demo: true });
    deleted[key] = result.deletedCount || 0;
  }
  return { database, deleted, counts: await getDemoCounts() };
}

async function upsert(Model, filter, doc) {
  const { key, ...fields } = doc;
  // Create-or-update via documents, not updateOne upsert: schema default
  // functions (e.g. Donation.quantityRemaining reading this.quantity) run
  // with a null `this` during update validators and crash the seed.
  const existing = await Model.findOne(filter);
  if (existing) {
    existing.set(fields);
    await existing.save({ timestamps: false });
  } else {
    await Model.create(fields);
  }
  const saved = await Model.findOne(filter).select('_id').lean();
  if (!saved) throw new Error(`Demo seed failed to upsert ${Model.modelName} (${key || 'record'}).`);
  return saved._id;
}

export async function seedDemoData({ reset = false, now = new Date(), env = process.env } = {}) {
  assertDemoSeedAllowed(env);
  const database = assertConnectedToDemoDb();
  if (reset) await resetDemoData();

  const dataset = buildDemoDataset(now);
  const password = env.DEMO_SEED_PASSWORD || DEMO_PASSWORD;
  const passwordHash = await bcrypt.hash(password, 12);
  const ids = new Map(); // dataset key -> ObjectId

  for (const user of dataset.users) {
    const id = await upsert(User, { email: user.email }, {
      ...user, passwordHash, passwordChangedAt: null, lastLoginAt: null,
    });
    ids.set(user.key, id);
  }
  for (const profile of dataset.donorProfiles) {
    const { userKey, ...rest } = profile;
    ids.set(profile.key, await upsert(DonorProfile, { user: ids.get(userKey) }, { ...rest, user: ids.get(userKey) }));
  }
  for (const org of dataset.organizations) {
    const { userKey, reviewedByKey, ...rest } = org;
    ids.set(org.key, await upsert(WelfareOrganization, { user: ids.get(userKey) }, {
      ...rest, user: ids.get(userKey),
      reviewedBy: reviewedByKey ? ids.get(reviewedByKey) : null,
    }));
  }
  for (const profile of dataset.volunteerProfiles) {
    const { userKey, reviewedByKey, ...rest } = profile;
    ids.set(profile.key, await upsert(VolunteerProfile, { user: ids.get(userKey) }, {
      ...rest, user: ids.get(userKey),
      reviewedBy: reviewedByKey ? ids.get(reviewedByKey) : null,
    }));
  }

  // Donations first without acceptedRequest (requests do not exist yet),
  // then requests, then back-fill the accepted pointers.
  for (const donation of dataset.donations) {
    const { donorKey, acceptedRequestKey, acceptedOrganizationKey, ...rest } = donation;
    ids.set(donation.key, await upsert(Donation, { title: donation.title, demo: true }, {
      ...rest, donor: ids.get(donorKey),
      acceptedRequest: null,
      acceptedOrganization: acceptedOrganizationKey ? ids.get(acceptedOrganizationKey) : null,
    }));
  }
  for (const request of dataset.requests) {
    const { donationKey, donorKey, organizationKey, ...rest } = request;
    ids.set(request.key, await upsert(
      DonationRequest,
      { donation: ids.get(donationKey), organization: ids.get(organizationKey) },
      { ...rest, donation: ids.get(donationKey), donor: ids.get(donorKey), organization: ids.get(organizationKey) }
    ));
  }
  for (const donation of dataset.donations) {
    if (!donation.acceptedRequestKey) continue;
    await Donation.updateOne(
      { _id: ids.get(donation.key) },
      { $set: { acceptedRequest: ids.get(donation.acceptedRequestKey) } },
      { timestamps: false }
    );
  }

  for (const pickup of dataset.pickups) {
    const { donationKey, requestKey, donorKey, organizationKey, verifiedByKey, ...rest } = pickup;
    // Active codes are rotated to fresh random values on every seed so the
    // deterministic dataset never ships a known live pickup code. The donor
    // reads the current code from Pickup Status, as in the real flow.
    const live = pickup.status === 'active'
      ? {
          code: String(crypto.randomInt(0, 1_000_000)).padStart(6, '0'),
          token: crypto.randomBytes(20).toString('hex'),
        }
      : {};
    ids.set(pickup.key, await upsert(PickupVerification, { donation: ids.get(donationKey) }, {
      ...rest, ...live,
      donation: ids.get(donationKey), request: ids.get(requestKey),
      donor: ids.get(donorKey), organization: ids.get(organizationKey),
      verifiedBy: verifiedByKey ? ids.get(verifiedByKey) : null,
    }));
  }

  for (const assignment of dataset.assignments) {
    const { requestKey, donationKey, donorKey, organizationKey, volunteerKey, assignedByKey, cancelledByKey, history, ...rest } = assignment;
    ids.set(assignment.key, await upsert(
      VolunteerAssignment,
      { request: ids.get(requestKey), volunteer: ids.get(volunteerKey), demo: true },
      {
        ...rest,
        request: ids.get(requestKey), donation: ids.get(donationKey),
        donor: ids.get(donorKey), organization: ids.get(organizationKey),
        volunteer: ids.get(volunteerKey), assignedBy: ids.get(assignedByKey),
        cancelledBy: cancelledByKey ? ids.get(cancelledByKey) : null,
        history: history.map(({ byKey, ...entry }) => ({ ...entry, by: byKey ? ids.get(byKey) : null })),
      }
    ));
  }

  // Append-only demo records: replace the demo set so re-seeding refreshes
  // dates without accumulating duplicates.
  await Promise.all([
    Distribution.deleteMany({ demo: true }),
    Notification.deleteMany({ demo: true }),
    ActivityLog.deleteMany({ demo: true }),
  ]);
  await Distribution.insertMany(
    dataset.distributions.map(({ key, donationKey, requestKey, organizationKey, recordedByKey, ...rest }) => ({
      ...rest, donation: ids.get(donationKey), request: ids.get(requestKey),
      organization: ids.get(organizationKey), recordedBy: ids.get(recordedByKey),
    })),
    { timestamps: false }
  );
  await Notification.insertMany(
    dataset.notifications.map(({ key, userKey, ...rest }) => ({ ...rest, user: ids.get(userKey) })),
    { timestamps: false }
  );
  await ActivityLog.insertMany(
    dataset.activityLogs.map(({ key, actorKey, entityKey, ...rest }) => ({
      ...rest,
      actor: actorKey ? ids.get(actorKey) : null,
      entityId: entityKey ? String(ids.get(entityKey) || '') : '',
    })),
    { timestamps: false }
  );

  return {
    database,
    reset,
    seededAt: new Date().toISOString(),
    counts: await getDemoCounts(),
    datasetCounts: demoDatasetCounts(dataset),
    accounts: DEMO_PRIMARY_ACCOUNTS,
    passwordSource: env.DEMO_SEED_PASSWORD ? 'DEMO_SEED_PASSWORD' : 'demo default (see demo login cards)',
  };
}
