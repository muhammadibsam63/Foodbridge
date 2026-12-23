// FOODBRIDGE — sample demo data loader.
// WARNING: This script CLEARS all FoodBridge collections and loads clearly labelled
// SAMPLE data for demos and hackathon walkthroughs. It is not real operational data.
// Usage: npm run seed

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../lib/mongodb.js';
import { AREA_MAP, SAFETY_DISCLAIMER } from '../lib/constants.js';
import User from '../models/User.js';
import DonorProfile from '../models/DonorProfile.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import Notification from '../models/Notification.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import ActivityLog from '../models/ActivityLog.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import ContactMessage from '../models/ContactMessage.js';
import Setting from '../models/Setting.js';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const now = new Date();
const nowMs = now.getTime();
const ago = (ms) => new Date(nowMs - ms);
const at = (hours) => new Date(nowMs + hours * HOUR);

const oid = () => new mongoose.Types.ObjectId();
const randomCode = () => String(crypto.randomInt(100000, 1000000));
const randomToken = () => crypto.randomBytes(24).toString('hex');

const DEMO = {
  admin: { email: 'muhammadibsam321@gmail.com', password: 'ibsam321' },
  donor: { email: 'donar@gmail.com', password: 'donor321' },
  donor2: { email: 'donor2@foodbridge.pk', password: 'Donor@1234' },
  donor3: { email: 'donor3@foodbridge.pk', password: 'Donor@1234' },
  donorSuspended: { email: 'donor4@foodbridge.pk', password: 'Donor@1234' },
  orgApproved: { email: 'welfareorganization@gmail.com', password: 'welfareorganization321' },
  orgApproved2: { email: 'org2@foodbridge.pk', password: 'Welfare@1234' },
  orgPending: { email: 'org3@foodbridge.pk', password: 'Welfare@1234' },
  orgRejected: { email: 'org4@foodbridge.pk', password: 'Welfare@1234' },
};

async function main() {
  const uri = process.env.MONGODB_URI || '';
  const dbName = (uri.split('/').pop() || '').split('?')[0];
  if ((process.env.NODE_ENV === 'production' || dbName === 'foodbridge') && !process.argv.includes('--force-prod')) {
    console.error('Refusing to seed: this looks like the production database. Re-run with --force-prod only if you truly intend to wipe it.');
    process.exit(1);
  }
  console.log('\nFOODBRIDGE sample data loader');
  console.log('----------------------------------------');
  await connectDB();
  console.log('Connected to MongoDB. Clearing existing FoodBridge collections…');

  await Promise.all([
    User.deleteMany({}),
    DonorProfile.deleteMany({}),
    WelfareOrganization.deleteMany({}),
    Donation.deleteMany({}),
    DonationRequest.deleteMany({}),
    PickupVerification.deleteMany({}),
    Notification.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    ActivityLog.deleteMany({}),
    PasswordResetToken.deleteMany({}),
    ContactMessage.deleteMany({}),
    Setting.deleteMany({}),
  ]);
  // Unique indexes must exist before insert (also creates the 2dsphere index on Donation).
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes().catch(() => {})));

  /* ------------------------------ Users ------------------------------ */

  const hash = (password) => bcrypt.hash(password, 10);
  const [adminHash, donorHash, welfareHash, donor2Hash, org2Hash] = await Promise.all([
    hash(DEMO.admin.password),
    hash(DEMO.donor.password),
    hash(DEMO.orgApproved.password),
    hash(DEMO.donor2.password),
    hash(DEMO.orgApproved2.password),
  ]);

  const ids = {
    admin: oid(),
    donor1: oid(),
    donor2: oid(),
    donor3: oid(),
    donorSuspended: oid(),
    org1: oid(),
    org2: oid(),
    org3: oid(),
    org4: oid(),
  };

  const user = ({ _id, name, email, role, passwordHash, createdAt, status = 'active', suspendedReason = '', suspendedAt = null }) => ({
    _id,
    name,
    email,
    passwordHash,
    role,
    status,
    suspendedReason,
    suspendedAt,
    emailVerified: true,
    passwordChangedAt: null,
    lastLoginAt: null,
    createdAt,
    updatedAt: createdAt,
  });

  const users = [
    user({ _id: ids.admin, name: 'FoodBridge Admin', email: DEMO.admin.email, role: 'admin', passwordHash: adminHash, createdAt: ago(180 * DAY) }),
    user({ _id: ids.donor1, name: 'Shahzain', email: DEMO.donor.email, role: 'donor', passwordHash: donorHash, createdAt: ago(160 * DAY) }),
    user({ _id: ids.donor2, name: 'Bilal Ahmed', email: DEMO.donor2.email, role: 'donor', passwordHash: donor2Hash, createdAt: ago(140 * DAY) }),
    user({ _id: ids.donor3, name: 'Ayesha Khan', email: DEMO.donor3.email, role: 'donor', passwordHash: donor2Hash, createdAt: ago(120 * DAY) }),
    user({
      _id: ids.donorSuspended,
      name: 'Kashif Mehmood',
      email: DEMO.donorSuspended.email,
      role: 'donor',
      passwordHash: donorHash,
      createdAt: ago(40 * DAY),
      status: 'suspended',
      suspendedReason: 'Sample record: listed food without complete preparation details after a warning.',
      suspendedAt: ago(6 * DAY),
    }),
    user({ _id: ids.org1, name: 'Muhammad Ali', email: DEMO.orgApproved.email, role: 'welfare', passwordHash: welfareHash, createdAt: ago(34 * DAY) }),
    user({ _id: ids.org2, name: 'Imran Qureshi', email: DEMO.orgApproved2.email, role: 'welfare', passwordHash: org2Hash, createdAt: ago(30 * DAY) }),
    user({ _id: ids.org3, name: 'Hina Tariq', email: DEMO.orgPending.email, role: 'welfare', passwordHash: org2Hash, createdAt: ago(10 * HOUR) }),
    user({ _id: ids.org4, name: 'Usman Ali', email: DEMO.orgRejected.email, role: 'welfare', passwordHash: org2Hash, createdAt: ago(4 * DAY) }),
  ];

  await User.insertMany(users, { timestamps: false });

  /* --------------------------- Donor profiles --------------------------- */

  const donorProfiles = [
    {
      _id: oid(),
      user: ids.donor1,
      donorType: 'Restaurant',
      phone: '+92 300 1112223',
      address: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
      area: 'Clifton',
      city: 'Karachi',
      lat: AREA_MAP.Clifton.lat,
      lng: AREA_MAP.Clifton.lng,
      bio: 'Sample donor profile. A family-run restaurant in Clifton that packs surplus food from catering orders.',
      createdAt: ago(160 * DAY),
      updatedAt: ago(160 * DAY),
    },
    {
      _id: oid(),
      user: ids.donor2,
      donorType: 'Bakery',
      phone: '+92 301 2223334',
      address: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
      area: 'Gulshan-e-Iqbal',
      city: 'Karachi',
      lat: AREA_MAP['Gulshan-e-Iqbal'].lat,
      lng: AREA_MAP['Gulshan-e-Iqbal'].lng,
      bio: 'Sample donor profile. A neighbourhood bakery that shares unsold bread, buns and rusks every week.',
      createdAt: ago(140 * DAY),
      updatedAt: ago(140 * DAY),
    },
    {
      _id: oid(),
      user: ids.donor3,
      donorType: 'Household',
      phone: '+92 302 3334445',
      address: 'Sample address: House 21, PECHS Block 2, Karachi',
      area: 'PECHS',
      city: 'Karachi',
      lat: AREA_MAP.PECHS.lat,
      lng: AREA_MAP.PECHS.lng,
      bio: 'Sample donor profile. Donates sealed ration packs after family events.',
      createdAt: ago(120 * DAY),
      updatedAt: ago(120 * DAY),
    },
    {
      _id: oid(),
      user: ids.donorSuspended,
      donorType: 'Other',
      phone: '+92 303 4445556',
      address: 'Sample address: Saddar, Karachi',
      area: 'Saddar',
      city: 'Karachi',
      lat: AREA_MAP.Saddar.lat,
      lng: AREA_MAP.Saddar.lng,
      bio: 'Sample suspended account for the admin demo.',
      createdAt: ago(40 * DAY),
      updatedAt: ago(6 * DAY),
    },
  ];

  await DonorProfile.insertMany(donorProfiles, { timestamps: false });

  /* ------------------------- Welfare organizations ------------------------- */

  const organizations = [
    {
      _id: oid(),
      user: ids.org1,
      orgName: 'Al-Noor Community Kitchen',
      regNumber: 'KHI-WO-1001 (sample)',
      contactPerson: 'Muhammad Ali',
      phone: '+92 300 1234567',
      website: '',
      description:
        'Sample organization profile for the FoodBridge demo. Al-Noor Community Kitchen is a fictional community kitchen in Clifton that serves daily meals and collects surplus food from local restaurants, bakeries and households.',
      address: 'Sample address: Community Hall, Block 2, Clifton, Karachi',
      area: 'Clifton',
      city: 'Karachi',
      lat: AREA_MAP.Clifton.lat,
      lng: AREA_MAP.Clifton.lng,
      capacityPerDay: 250,
      foodTypes: ['cooked_meals', 'bakery', 'fresh_produce', 'fruits', 'packaged_groceries', 'dry_rations'],
      vehicleType: 'Van / Pickup',
      documents: [{ name: 'Registration certificate (sample document)', url: 'https://example.com/foodbridge-sample-docs/al-noor-registration.pdf' }],
      verificationStatus: 'approved',
      verificationNote: 'Sample approval note: details checked during the demo setup.',
      reviewedBy: ids.admin,
      reviewedAt: ago(28 * DAY),
      submittedAt: ago(32 * DAY),
      createdAt: ago(32 * DAY),
      updatedAt: ago(28 * DAY),
    },
    {
      _id: oid(),
      user: ids.org2,
      orgName: 'Barakat Welfare Trust',
      regNumber: 'KHI-WO-1002 (sample)',
      contactPerson: 'Imran Qureshi',
      phone: '+92 301 2345678',
      website: '',
      description:
        'Sample organization profile for the FoodBridge demo. Barakat Welfare Trust is a fictional welfare trust that runs a weekly ration drive and a small community kitchen.',
      address: 'Sample address: Trust Office, Block 13, Gulshan-e-Iqbal, Karachi',
      area: 'Gulshan-e-Iqbal',
      city: 'Karachi',
      lat: AREA_MAP['Gulshan-e-Iqbal'].lat,
      lng: AREA_MAP['Gulshan-e-Iqbal'].lng,
      capacityPerDay: 180,
      foodTypes: ['cooked_meals', 'dry_rations', 'packaged_groceries', 'fruits'],
      vehicleType: 'Motorcycle',
      documents: [],
      verificationStatus: 'approved',
      verificationNote: '',
      reviewedBy: ids.admin,
      reviewedAt: ago(24 * DAY),
      submittedAt: ago(27 * DAY),
      createdAt: ago(27 * DAY),
      updatedAt: ago(24 * DAY),
    },
    {
      _id: oid(),
      user: ids.org3,
      orgName: 'Rehmat Food Bank',
      regNumber: 'KHI-WO-1003 (sample)',
      contactPerson: 'Hina Tariq',
      phone: '+92 302 3456789',
      website: 'https://example.com/rehmat-food-bank',
      description:
        'Sample organization profile for the FoodBridge demo. Rehmat Food Bank is a fictional food bank in North Nazimabad applying for verification.',
      address: 'Sample address: Plot 9, Block H, North Nazimabad, Karachi',
      area: 'North Nazimabad',
      city: 'Karachi',
      lat: AREA_MAP['North Nazimabad'].lat,
      lng: AREA_MAP['North Nazimabad'].lng,
      capacityPerDay: 120,
      foodTypes: ['cooked_meals', 'bakery', 'dry_rations'],
      vehicleType: 'Car',
      documents: [{ name: 'Introduction letter (sample document)', url: 'https://example.com/foodbridge-sample-docs/rehmat-introduction.pdf' }],
      verificationStatus: 'pending',
      verificationNote: '',
      reviewedBy: null,
      reviewedAt: null,
      submittedAt: ago(8 * HOUR),
      createdAt: ago(8 * HOUR),
      updatedAt: ago(8 * HOUR),
    },
    {
      _id: oid(),
      user: ids.org4,
      orgName: 'Sadaqat Relief Foundation',
      regNumber: 'KHI-WO-1004 (sample)',
      contactPerson: 'Usman Ali',
      phone: '+92 303 4567890',
      website: '',
      description:
        'Sample organization profile for the FoodBridge demo. Sadaqat Relief Foundation is a fictional organization whose sample application was rejected because the registration number could not be verified.',
      address: 'Sample address: Sector 5, Korangi, Karachi',
      area: 'Korangi',
      city: 'Karachi',
      lat: AREA_MAP.Korangi.lat,
      lng: AREA_MAP.Korangi.lng,
      capacityPerDay: 90,
      foodTypes: ['cooked_meals', 'packaged_groceries'],
      vehicleType: '',
      documents: [],
      verificationStatus: 'rejected',
      verificationNote: 'The registration number could not be verified. Add a link to your registration certificate and resubmit.',
      reviewedBy: ids.admin,
      reviewedAt: ago(3 * DAY),
      submittedAt: ago(4 * DAY),
      createdAt: ago(4 * DAY),
      updatedAt: ago(3 * DAY),
    },
  ];

  await WelfareOrganization.insertMany(organizations, { timestamps: false });

  /* ------------------------------ Donations ------------------------------ */

  const ORG1 = {
    name: 'Al-Noor Community Kitchen',
    user: ids.org1,
    contactPerson: 'Muhammad Ali',
    phone: '+92 300 1234567',
    vehicle: 'Van / Pickup',
  };
  const ORG2 = {
    name: 'Barakat Welfare Trust',
    user: ids.org2,
    contactPerson: 'Imran Qureshi',
    phone: '+92 301 2345678',
    vehicle: 'Motorcycle',
  };

  const makeDonation = (data) => {
    const area = AREA_MAP[data.pickupArea] || AREA_MAP.Clifton;
    const { createdAt, updatedAt, ...rest } = data;
    return {
      _id: oid(),
      city: 'Karachi',
      lat: area.lat,
      lng: area.lng,
      location: { type: 'Point', coordinates: [area.lng, area.lat] },
      quantityRemaining: data.quantity,
      descriptionAiGenerated: false,
      imageUrl: '',
      specialInstructions: '',
      safetyAcknowledged: true,
      requestsCount: 0,
      acceptedRequest: null,
      acceptedOrganization: null,
      publishedAt: data.publishedAt === undefined ? data.createdAt : data.publishedAt,
      acceptedAt: null,
      readyAt: null,
      pickedUpAt: null,
      completedAt: null,
      cancelledAt: null,
      expiredAt: null,
      moderationNote: '',
      createdAt,
      updatedAt: updatedAt || createdAt,
      ...rest,
    };
  };

  // Live listings available for organizations to request.
  const A1 = makeDonation({
    donor: ids.donor1,
    title: 'Chicken Biryani & Raita – 40 Servings',
    category: 'cooked_meals',
    description:
      'Freshly cooked chicken biryani with zeera raita, packed in covered food-grade trays in our restaurant kitchen. Best collected hot during the pickup window. No vegetarian option in this batch.',
    descriptionAiGenerated: true,
    quantity: 40,
    quantityUnit: 'servings',
    preparationAt: ago(20 * MIN),
    pickupWindowStart: at(1),
    pickupWindowEnd: at(3),
    storageConditions: 'hot_holding',
    imageUrl: '/images/cooked.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Clifton',
    specialInstructions: 'Please bring insulated containers or a cooler. Ring the kitchen bell at the service entrance and ask for Sadia.',
    status: 'available',
    createdAt: ago(1.5 * HOUR),
  });

  const A2 = makeDonation({
    donor: ids.donor2,
    title: 'Fresh Buns & Rusk – 12 kg',
    category: 'bakery',
    description:
      'Bakery surplus from this morning: soft burger buns and twice-baked rusk, packed in clean sealed bags. Stored in a dry, covered area away from sunlight.',
    quantity: 12,
    quantityUnit: 'kg',
    preparationAt: ago(3 * HOUR),
    pickupWindowStart: at(1),
    pickupWindowEnd: at(18),
    storageConditions: 'ambient',
    imageUrl: '/images/bakery.jpg',
    pickupAddress: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
    pickupArea: 'Gulshan-e-Iqbal',
    specialInstructions: 'Collect from the back counter and ask for Bilal. Bring your own crates.',
    status: 'available',
    createdAt: ago(3 * HOUR),
  });

  const A3 = makeDonation({
    donor: ids.donor1,
    title: 'Seasonal Vegetables & Greens – 25 kg',
    category: 'fresh_produce',
    description:
      'Assorted fresh vegetables from our morning market pickup: potatoes, tomatoes, onions, seasonal greens and carrots. Inspected and sorted; some items are best used within two days.',
    quantity: 25,
    quantityUnit: 'kg',
    preparationAt: ago(4 * HOUR),
    pickupWindowStart: at(2),
    pickupWindowEnd: at(30),
    storageConditions: 'ambient',
    imageUrl: '/images/produce.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Saddar',
    specialInstructions: 'Please bring clean crates or sacks for transport.',
    status: 'available',
    requestsCount: 1,
    createdAt: ago(5 * HOUR),
  });

  const A4 = makeDonation({
    donor: ids.donor3,
    title: 'Sealed Rice & Flour Ration Packs – 15 packs',
    category: 'packaged_groceries',
    description:
      'Sealed 5 kg bags of rice and flour bought for a family event and left over. Packets are unopened and stored dry. Please check the expiry date printed on each packet at collection.',
    quantity: 15,
    quantityUnit: 'packs',
    preparationAt: ago(2 * DAY),
    pickupWindowStart: at(4),
    pickupWindowEnd: at(48),
    storageConditions: 'ambient',
    imageUrl: '/images/rations.jpg',
    pickupAddress: 'Sample address: House 21, PECHS Block 2, Karachi',
    pickupArea: 'PECHS',
    specialInstructions: 'Collect from the building gate; call on arrival.',
    status: 'requested',
    requestsCount: 1,
    createdAt: ago(6 * HOUR),
  });

  const A5 = makeDonation({
    donor: ids.donor2,
    title: 'Fresh Apples & Bananas – 18 kg',
    category: 'fruits',
    description:
      'Surplus fresh apples and bananas from our shop display. Hand-selected fruit with no spoiled items; best enjoyed within two days.',
    quantity: 18,
    quantityUnit: 'kg',
    preparationAt: ago(2 * HOUR),
    pickupWindowStart: at(1),
    pickupWindowEnd: at(26),
    storageConditions: 'ambient',
    imageUrl: '/images/fruits.jpg',
    pickupAddress: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
    pickupArea: 'Gulshan-e-Iqbal',
    status: 'available',
    createdAt: ago(2 * HOUR),
  });

  // Donation with a pending incoming request for donor1.
  const R1 = makeDonation({
    donor: ids.donor1,
    title: 'Daal Chawal & Salad – 30 Servings',
    category: 'cooked_meals',
    description:
      'Daal chana with white rice and fresh salad, cooled and packed in covered containers. Please keep refrigerated until reheating.',
    quantity: 30,
    quantityUnit: 'servings',
    preparationAt: ago(1 * HOUR),
    pickupWindowStart: at(2),
    pickupWindowEnd: at(22),
    storageConditions: 'refrigerated',
    imageUrl: '/images/cooked.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Clifton',
    specialInstructions: 'Reheat thoroughly before serving. Containers cannot be returned.',
    status: 'requested',
    requestsCount: 1,
    createdAt: ago(40 * MIN),
  });

  // Accepted donation waiting for the donor to mark it ready (no code yet).
  const REQ_ACCEPTED_ID = oid();
  const AC1 = makeDonation({
    donor: ids.donor2,
    title: 'Assorted Biscuits & Rusks – 10 kg',
    category: 'bakery',
    description:
      'Assorted surplus biscuits, rusks and dry cakes from the bakery, all packed in sealed boxes.',
    quantity: 10,
    quantityUnit: 'kg',
    preparationAt: ago(2 * HOUR),
    pickupWindowStart: at(4),
    pickupWindowEnd: at(30),
    storageConditions: 'ambient',
    imageUrl: '/images/bakery.jpg',
    pickupAddress: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
    pickupArea: 'Gulshan-e-Iqbal',
    status: 'accepted',
    acceptedRequest: REQ_ACCEPTED_ID,
    acceptedOrganization: ORG1.user,
    acceptedAt: ago(30 * MIN),
    requestsCount: 1,
    createdAt: ago(5 * HOUR),
    updatedAt: ago(30 * MIN),
  });

  // Ready for pickup with an ACTIVE one-time code (demo pickup verification).
  const REQ_READY_ID = oid();
  const RD1 = makeDonation({
    donor: ids.donor1,
    title: 'Vegetable Pulao & Zeera Raita – 50 Servings',
    category: 'cooked_meals',
    description:
      'Vegetable pulao with zeera raita, cooked for a catering order and kept refrigerated in covered trays.',
    quantity: 50,
    quantityUnit: 'servings',
    preparationAt: ago(2 * HOUR),
    pickupWindowStart: ago(20 * MIN),
    pickupWindowEnd: at(10),
    storageConditions: 'refrigerated',
    imageUrl: '/images/cooked.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Clifton',
    specialInstructions: 'Please bring a cooler and collect within the window. Ring the kitchen bell at the service entrance.',
    status: 'ready_for_pickup',
    acceptedRequest: REQ_READY_ID,
    acceptedOrganization: ORG1.user,
    acceptedAt: ago(1 * HOUR),
    readyAt: ago(25 * MIN),
    requestsCount: 1,
    createdAt: ago(3 * HOUR),
    updatedAt: ago(25 * MIN),
  });

  // Picked up and verified; waiting for the organization to record distribution.
  const REQ_PICKED_ID = oid();
  const PU1 = makeDonation({
    donor: ids.donor2,
    title: 'Whole Wheat Bread & Buns – 15 kg',
    category: 'bakery',
    description: 'Whole wheat loaves and buns baked this morning. Stored covered at room temperature.',
    quantity: 15,
    quantityUnit: 'kg',
    preparationAt: ago(6 * HOUR),
    pickupWindowStart: ago(2 * HOUR),
    pickupWindowEnd: at(8),
    storageConditions: 'ambient',
    imageUrl: '/images/bakery.jpg',
    pickupAddress: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
    pickupArea: 'Gulshan-e-Iqbal',
    status: 'picked_up',
    acceptedRequest: REQ_PICKED_ID,
    acceptedOrganization: ORG1.user,
    acceptedAt: ago(5 * HOUR),
    readyAt: ago(4 * HOUR),
    pickedUpAt: ago(1 * HOUR),
    requestsCount: 1,
    createdAt: ago(9 * HOUR),
    updatedAt: ago(1 * HOUR),
  });

  // Closed listings for history, filters and admin demos.
  const REQ_EXPIRED_ID = oid();
  const E1 = makeDonation({
    donor: ids.donor2,
    title: 'Samosa Chaat – 25 Servings',
    category: 'cooked_meals',
    description: 'Sample expired listing: samosa chaat that was not collected in time. Kept for demo history.',
    quantity: 25,
    quantityUnit: 'servings',
    preparationAt: ago(3 * DAY),
    pickupWindowStart: ago(52 * HOUR),
    pickupWindowEnd: ago(48 * HOUR),
    storageConditions: 'ambient',
    imageUrl: '/images/cooked.jpg',
    pickupAddress: 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi',
    pickupArea: 'Gulshan-e-Iqbal',
    status: 'expired',
    expiredAt: ago(48 * HOUR),
    requestsCount: 1,
    createdAt: ago(74 * HOUR),
    updatedAt: ago(48 * HOUR),
  });

  const REQ_CANCELLED_ID = oid();
  const X1 = makeDonation({
    donor: ids.donor1,
    title: 'Fruit Chaat – 20 Servings',
    category: 'fruits',
    description: 'Sample cancelled listing: fruit chaat that was cancelled by the donor before pickup.',
    quantity: 20,
    quantityUnit: 'servings',
    preparationAt: ago(60 * HOUR),
    pickupWindowStart: ago(48 * HOUR),
    pickupWindowEnd: ago(24 * HOUR),
    storageConditions: 'ambient',
    imageUrl: '/images/fruits.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Clifton',
    status: 'cancelled',
    cancelledAt: ago(43 * HOUR),
    requestsCount: 1,
    createdAt: ago(62 * HOUR),
    updatedAt: ago(43 * HOUR),
  });

  const J1 = makeDonation({
    donor: ids.donor3,
    title: 'Homemade Mango Pickle – 8 boxes',
    category: 'other',
    description: 'Sample rejected listing: homemade pickle boxes with incomplete preparation and storage details.',
    quantity: 8,
    quantityUnit: 'boxes',
    preparationAt: ago(5 * DAY),
    pickupWindowStart: ago(4 * DAY),
    pickupWindowEnd: ago(3 * DAY),
    storageConditions: 'ambient',
    imageUrl: '/images/produce.jpg',
    pickupAddress: 'Sample address: House 21, PECHS Block 2, Karachi',
    pickupArea: 'PECHS',
    status: 'rejected',
    moderationNote: 'Listing did not include enough preparation and storage information. Please add clear details and list again.',
    createdAt: ago(122 * HOUR),
    updatedAt: ago(3 * DAY),
  });

  const D1 = makeDonation({
    donor: ids.donor1,
    title: 'Catering Surplus Trays – 25 Servings',
    category: 'cooked_meals',
    description: 'Sample draft: unopened catering trays kept refrigerated after an event. Finish the details and publish when ready.',
    quantity: 25,
    quantityUnit: 'servings',
    preparationAt: ago(1 * HOUR),
    pickupWindowStart: at(20),
    pickupWindowEnd: at(40),
    storageConditions: 'refrigerated',
    imageUrl: '/images/cooked.jpg',
    pickupAddress: 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
    pickupArea: 'Clifton',
    status: 'draft',
    publishedAt: null,
    createdAt: ago(30 * MIN),
  });

  // Completed history spread over the last 6 months (real trend and impact data).
  const COMPLETED = [
    { key: 'c1', donor: ids.donor1, title: 'Nihari & Naan – 60 Servings', category: 'cooked_meals', unit: 'servings', qty: 60, area: 'Clifton', image: '/images/cooked.jpg', days: 150, org: ORG1, served: 65, notes: 'Served at the weekend community lunch in Clifton.', desc: 'Slow-cooked beef nihari with fresh naan from our kitchen, packed in covered trays.' },
    { key: 'c2', donor: ids.donor2, title: 'Bakery Surplus Boxes – 20 boxes', category: 'bakery', unit: 'boxes', qty: 20, area: 'Gulshan-e-Iqbal', image: '/images/bakery.jpg', days: 111, org: ORG2, served: 90, notes: 'Shared with families during the weekly ration drive.', desc: 'Mixed boxes of buns, bread and rusks packed on the same day.' },
    { key: 'c3', donor: ids.donor1, title: 'Chicken Karahi & Roti – 45 Servings', category: 'cooked_meals', unit: 'servings', qty: 45, area: 'Clifton', image: '/images/cooked.jpg', days: 85, org: ORG1, served: 50, notes: 'Served hot for dinner at the community kitchen.', desc: 'Chicken karahi with tandoori roti, packed in covered trays and kept warm for pickup.' },
    { key: 'c4', donor: ids.donor3, title: 'Grocery Ration Packs – 12 packs', category: 'dry_rations', unit: 'packs', qty: 12, area: 'PECHS', image: '/images/rations.jpg', days: 58, org: ORG2, served: 36, notes: 'Distributed to 12 families in the trust area.', desc: 'Sealed ration packs with rice, flour, pulses and cooking oil.' },
    { key: 'c5', donor: ids.donor2, title: 'Fresh Fruit Crates – 30 kg', category: 'fruits', unit: 'kg', qty: 30, area: 'Gulshan-e-Iqbal', image: '/images/fruits.jpg', days: 31, org: ORG1, served: 120, notes: 'Served as fresh fruit after lunch at the community kitchen.', desc: 'Crates of seasonal fruit from the shop, hand-sorted before pickup.' },
    { key: 'c6', donor: ids.donor1, title: 'Haleem & Naan – 80 Servings', category: 'cooked_meals', unit: 'servings', qty: 80, area: 'Clifton', image: '/images/cooked.jpg', days: 9, org: ORG1, served: 80, notes: 'Served hot at the Al-Noor community kitchen dinner.', desc: 'Wheat and lentil haleem with naan, cooked for a catering order and kept refrigerated until pickup.' },
    { key: 'c7', donor: ids.donor3, title: 'Mixed Vegetables – 20 kg', category: 'fresh_produce', unit: 'kg', qty: 20, area: 'PECHS', image: '/images/produce.jpg', days: 130, org: ORG1, served: 110, notes: 'Cooked into mixed vegetable curry for the daily kitchen.', desc: 'Fresh mixed vegetables from a family event, sorted and packed in crates.' },
  ];

  const completedDonations = COMPLETED.map((c) => {
    const createdAt = ago(c.days * DAY);
    const acceptedAt = ago((c.days - 0.1) * DAY);
    const readyAt = ago((c.days - 0.2) * DAY);
    const pickedUpAt = ago((c.days - 0.27) * DAY);
    const completedAt = ago((c.days - 0.29) * DAY);
    const reqId = oid();
    const doc = makeDonation({
      donor: c.donor,
      title: c.title,
      category: c.category,
      description: c.desc,
      quantity: c.qty,
      quantityUnit: c.unit,
      preparationAt: ago((c.days - 0.02) * DAY),
      pickupWindowStart: ago((c.days - 0.05) * DAY),
      pickupWindowEnd: ago((c.days - 0.25) * DAY),
      storageConditions: 'refrigerated',
      imageUrl: c.image,
      pickupAddress: c.area === 'PECHS' ? 'Sample address: House 21, PECHS Block 2, Karachi' : c.area === 'Gulshan-e-Iqbal' ? 'Sample address: Sunrise Bakery, Block 6, Gulshan-e-Iqbal, Karachi' : 'Sample address: Karachi Spice Kitchen, Block 4, Clifton, Karachi',
      pickupArea: c.area,
      status: 'completed',
      acceptedRequest: reqId,
      acceptedOrganization: c.org.user,
      acceptedAt,
      readyAt,
      pickedUpAt,
      completedAt,
      requestsCount: 1,
      createdAt,
      updatedAt: completedAt,
    });
    const verification = {
      _id: oid(),
      donation: doc._id,
      request: reqId,
      donor: c.donor,
      organization: c.org.user,
      code: randomCode(),
      token: randomToken(),
      status: 'used',
      issuedAt: readyAt,
      expiresAt: new Date(readyAt.getTime() + 48 * HOUR),
      usedAt: pickedUpAt,
      verifiedBy: c.org.user,
      method: c.days % 2 === 0 ? 'code' : 'qr',
      createdAt: readyAt,
      updatedAt: pickedUpAt,
    };
    const request = {
      _id: reqId,
      donation: doc._id,
      donor: c.donor,
      organization: c.org.user,
      organizationName: c.org.name,
      requestedQuantity: c.qty,
      collectionNotes: 'Sample collection plan: pickup by van during the agreed window.',
      pickupContactName: c.org.contactPerson,
      pickupContactPhone: c.org.phone,
      vehicleType: c.org.vehicle,
      status: 'completed',
      donorResponseNote: 'Approved. Please collect during the pickup window.',
      respondedAt: acceptedAt,
      readyAt,
      pickedUpAt,
      completedAt,
      distributionNotes: c.notes,
      distributedCount: c.served,
      createdAt: new Date(createdAt.getTime() + 2 * HOUR),
      updatedAt: completedAt,
    };
    return { donation: doc, request, verification, meta: c };
  });

  const liveDonations = [A1, A2, A3, A4, A5, R1, AC1, RD1, PU1, E1, X1, J1, D1];
  await Donation.insertMany([...liveDonations, ...completedDonations.map((c) => c.donation)], { timestamps: false });

  /* ------------------------------ Requests ------------------------------ */

  const baseRequest = (data) =>
    makeRequest({
      collectionNotes: '',
      donorResponseNote: '',
      respondedAt: null,
      readyAt: null,
      pickedUpAt: null,
      completedAt: null,
      distributionNotes: '',
      distributedCount: null,
      ...data,
    });

  function makeRequest(data) {
    const { createdAt, updatedAt, ...rest } = data;
    return { _id: oid(), vehicleType: '', createdAt, updatedAt: updatedAt || createdAt, ...rest };
  }

  const requests = [
    baseRequest({
      donation: R1._id,
      donor: ids.donor1,
      organization: ORG2.user,
      organizationName: ORG2.name,
      requestedQuantity: 30,
      collectionNotes: 'We can collect between 6 and 8 PM with insulated containers.',
      pickupContactName: ORG2.contactPerson,
      pickupContactPhone: ORG2.phone,
      vehicleType: ORG2.vehicle,
      status: 'pending',
      createdAt: ago(38 * MIN),
    }),
    baseRequest({
      donation: A4._id,
      donor: ids.donor3,
      organization: ORG1.user,
      organizationName: ORG1.name,
      requestedQuantity: 15,
      collectionNotes: 'Our van can collect tomorrow morning and bring clean crates.',
      pickupContactName: ORG1.contactPerson,
      pickupContactPhone: ORG1.phone,
      vehicleType: ORG1.vehicle,
      status: 'pending',
      createdAt: ago(15 * MIN),
    }),
    baseRequest({
      donation: A3._id,
      donor: ids.donor1,
      organization: ORG2.user,
      organizationName: ORG2.name,
      requestedQuantity: 12,
      collectionNotes: 'We would like half of the vegetables for our weekly ration drive.',
      pickupContactName: ORG2.contactPerson,
      pickupContactPhone: ORG2.phone,
      vehicleType: ORG2.vehicle,
      status: 'rejected',
      donorResponseNote: 'Thank you for your request. Another organization can collect sooner, so please try our next listing.',
      respondedAt: ago(1 * HOUR),
      createdAt: ago(2 * HOUR),
      updatedAt: ago(1 * HOUR),
    }),
    baseRequest({
      _id: REQ_ACCEPTED_ID,
      donation: AC1._id,
      donor: ids.donor2,
      organization: ORG1.user,
      organizationName: ORG1.name,
      requestedQuantity: 10,
      collectionNotes: 'Van will collect during the pickup window.',
      pickupContactName: ORG1.contactPerson,
      pickupContactPhone: ORG1.phone,
      vehicleType: ORG1.vehicle,
      status: 'approved',
      donorResponseNote: 'Approved. The boxes will be ready at the back counter.',
      respondedAt: ago(30 * MIN),
      createdAt: ago(1.2 * HOUR),
      updatedAt: ago(30 * MIN),
    }),
    baseRequest({
      _id: REQ_READY_ID,
      donation: RD1._id,
      donor: ids.donor1,
      organization: ORG1.user,
      organizationName: ORG1.name,
      requestedQuantity: 50,
      collectionNotes: 'Van with a cooler can collect tonight.',
      pickupContactName: ORG1.contactPerson,
      pickupContactPhone: ORG1.phone,
      vehicleType: ORG1.vehicle,
      status: 'approved',
      donorResponseNote: 'Approved. The trays are packed and waiting in the kitchen fridge.',
      respondedAt: ago(1 * HOUR),
      readyAt: ago(25 * MIN),
      createdAt: ago(1.8 * HOUR),
      updatedAt: ago(25 * MIN),
    }),
    baseRequest({
      _id: REQ_PICKED_ID,
      donation: PU1._id,
      donor: ids.donor2,
      organization: ORG1.user,
      organizationName: ORG1.name,
      requestedQuantity: 15,
      collectionNotes: 'Van will collect before the evening rush.',
      pickupContactName: ORG1.contactPerson,
      pickupContactPhone: ORG1.phone,
      vehicleType: ORG1.vehicle,
      status: 'approved',
      donorResponseNote: 'Approved. Ask for Bilal at the back counter.',
      respondedAt: ago(5 * HOUR),
      readyAt: ago(4 * HOUR),
      pickedUpAt: ago(1 * HOUR),
      createdAt: ago(5.5 * HOUR),
      updatedAt: ago(1 * HOUR),
    }),
    baseRequest({
      donation: E1._id,
      donor: ids.donor2,
      organization: ORG1.user,
      organizationName: ORG1.name,
      requestedQuantity: 25,
      collectionNotes: 'Sample request that expired with the donation.',
      pickupContactName: ORG1.contactPerson,
      pickupContactPhone: ORG1.phone,
      vehicleType: ORG1.vehicle,
      status: 'expired',
      createdAt: ago(73 * HOUR),
      updatedAt: ago(48 * HOUR),
    }),
    baseRequest({
      _id: REQ_CANCELLED_ID,
      donation: X1._id,
      donor: ids.donor1,
      organization: ORG2.user,
      organizationName: ORG2.name,
      requestedQuantity: 20,
      collectionNotes: 'Sample request that was withdrawn by the organization.',
      pickupContactName: ORG2.contactPerson,
      pickupContactPhone: ORG2.phone,
      vehicleType: ORG2.vehicle,
      status: 'cancelled',
      respondedAt: ago(50 * HOUR),
      createdAt: ago(61 * HOUR),
      updatedAt: ago(50 * HOUR),
    }),
    ...completedDonations.map((c) => c.request),
  ];

  await DonationRequest.insertMany(requests, { timestamps: false });

  /* -------------------------- Pickup verifications -------------------------- */

  const RD1_ISSUED = ago(25 * MIN);
  const PU1_ISSUED = ago(4 * HOUR);
  const E1_ISSUED = ago(52 * HOUR);

  const verifications = [
    {
      _id: oid(),
      donation: RD1._id,
      request: REQ_READY_ID,
      donor: ids.donor1,
      organization: ORG1.user,
      code: '482913',
      token: randomToken(),
      status: 'active',
      issuedAt: RD1_ISSUED,
      expiresAt: new Date(RD1_ISSUED.getTime() + 48 * HOUR).getTime() > nowMs + 12 * HOUR ? at(12) : new Date(RD1_ISSUED.getTime() + 48 * HOUR),
      usedAt: null,
      verifiedBy: null,
      method: 'code',
      createdAt: RD1_ISSUED,
      updatedAt: RD1_ISSUED,
    },
    {
      _id: oid(),
      donation: PU1._id,
      request: REQ_PICKED_ID,
      donor: ids.donor2,
      organization: ORG1.user,
      code: '715204',
      token: randomToken(),
      status: 'used',
      issuedAt: PU1_ISSUED,
      expiresAt: new Date(PU1_ISSUED.getTime() + 48 * HOUR),
      usedAt: ago(1 * HOUR),
      verifiedBy: ORG1.user,
      method: 'code',
      createdAt: PU1_ISSUED,
      updatedAt: ago(1 * HOUR),
    },
    {
      _id: oid(),
      donation: E1._id,
      request: REQ_EXPIRED_ID,
      donor: ids.donor2,
      organization: ORG1.user,
      code: randomCode(),
      token: randomToken(),
      status: 'expired',
      issuedAt: E1_ISSUED,
      expiresAt: ago(48 * HOUR),
      usedAt: null,
      verifiedBy: null,
      method: 'code',
      createdAt: E1_ISSUED,
      updatedAt: ago(48 * HOUR),
    },
    ...completedDonations.map((c) => c.verification),
  ];

  await PickupVerification.insertMany(verifications, { timestamps: false });

  /* ---------------------------- Notifications ---------------------------- */

  const notifications = [
    { user: ids.donor1, type: 'request_new', title: 'New donation request', message: `${ORG2.name} requested 30 servings of "Daal Chawal & Salad – 30 Servings". Review the request and respond.`, link: '/donor/requests', read: false, readAt: null, createdAt: ago(38 * MIN) },
    { user: ids.donor1, type: 'request_new', title: 'New donation request', message: `${ORG2.name} requested 12 kg of "Seasonal Vegetables & Greens – 25 kg".`, link: '/donor/requests', read: true, readAt: ago(105 * MIN), createdAt: ago(2 * HOUR) },
    { user: ids.donor1, type: 'donation_completed', title: 'Donation completed', message: `${ORG1.name} recorded the distribution of "Haleem & Naan – 80 Servings". 80 people were served. Thank you for rescuing food!`, link: '/donor/history', read: true, readAt: ago(8 * DAY), createdAt: ago(8 * DAY) },
    { user: ids.donor2, type: 'request_new', title: 'New donation request', message: `${ORG1.name} requested 10 kg of "Assorted Biscuits & Rusks – 10 kg".`, link: '/donor/requests', read: true, readAt: ago(35 * MIN), createdAt: ago(1.2 * HOUR) },
    { user: ids.donor2, type: 'pickup_verified', title: 'Pickup verified', message: `${ORG1.name} verified the pickup of "Whole Wheat Bread & Buns – 15 kg".`, link: '/donor/pickups', read: false, readAt: null, createdAt: ago(1 * HOUR) },
    { user: ids.donor3, type: 'request_new', title: 'New donation request', message: `${ORG1.name} requested all 15 packs of "Sealed Rice & Flour Ration Packs – 15 packs".`, link: '/donor/requests', read: false, readAt: null, createdAt: ago(15 * MIN) },
    { user: ids.org1, type: 'org_verification', title: 'Organization verified', message: `${ORG1.name} is now a verified organization on FoodBridge. You can browse and request available food.`, link: '/welfare', read: true, readAt: ago(27 * DAY), createdAt: ago(28 * DAY) },
    { user: ids.org1, type: 'pickup_ready', title: 'Donation marked ready for pickup', message: `"Vegetable Pulao & Zeera Raita – 50 Servings" is ready. Collect it during the window and verify the pickup with the one-time code or QR token.`, link: '/welfare/pickups', read: false, readAt: null, createdAt: ago(25 * MIN) },
    { user: ids.org1, type: 'pickup_verified', title: 'Pickup verified', message: `Pickup of "Whole Wheat Bread & Buns – 15 kg" was verified. Record the distribution to complete the donation.`, link: '/welfare/distribution', read: true, readAt: ago(55 * MIN), createdAt: ago(1 * HOUR) },
    { user: ids.org1, type: 'request_accepted', title: 'Request accepted', message: `${ORG1.name}'s request for "Assorted Biscuits & Rusks – 10 kg" was accepted by the donor.`, link: '/welfare/accepted', read: true, readAt: ago(29 * MIN), createdAt: ago(30 * MIN) },
    { user: ids.org2, type: 'org_verification', title: 'Organization verified', message: `${ORG2.name} is now a verified organization on FoodBridge. You can browse and request available food.`, link: '/welfare', read: true, readAt: ago(23 * DAY), createdAt: ago(24 * DAY) },
    { user: ids.org2, type: 'request_rejected', title: 'Request not accepted', message: `Your request for "Seasonal Vegetables & Greens – 25 kg" was not accepted. Donor note: Another organization can collect sooner.`, link: '/welfare/requests', read: true, readAt: ago(60 * MIN), createdAt: ago(1 * HOUR) },
    { user: ids.org3, type: 'system', title: 'Application received', message: 'Your organization application was received. An admin will review it soon. You will get a notification when a decision is made.', link: '/welfare/profile', read: false, readAt: null, createdAt: ago(8 * HOUR) },
    { user: ids.org4, type: 'org_verification', title: 'Verification not approved', message: 'Your verification was not approved. Reason: The registration number could not be verified. Update your organization profile and resubmit it for review.', link: '/welfare/profile', read: true, readAt: ago(3 * DAY), createdAt: ago(3 * DAY) },
    { user: ids.admin, type: 'admin_alert', title: 'New organization application', message: `${organizations[2].orgName} (${organizations[2].area}) submitted an application for verification.`, link: '/admin/verifications', read: false, readAt: null, createdAt: ago(8 * HOUR) },
    { user: ids.admin, type: 'admin_alert', title: 'New organization application', message: `${organizations[3].orgName} (${organizations[3].area}) submitted an application for verification.`, link: '/admin/verifications', read: true, readAt: ago(3 * DAY), createdAt: ago(4 * DAY) },
  ].map((n) => ({ _id: oid(), ...n, updatedAt: n.createdAt }));

  await Notification.insertMany(notifications, { timestamps: false });

  /* ----------------------------- Activity log ----------------------------- */

  const admin = { id: ids.admin, name: 'FoodBridge Admin' };
  const logs = [
    { actor: admin.id, actorName: admin.name, actorRole: 'admin', action: 'org.approve', entityType: 'WelfareOrganization', entityId: String(organizations[0]._id), description: `Approved organization "${ORG1.name}"`, meta: { orgName: ORG1.name }, createdAt: ago(28 * DAY) },
    { actor: admin.id, actorName: admin.name, actorRole: 'admin', action: 'org.approve', entityType: 'WelfareOrganization', entityId: String(organizations[1]._id), description: `Approved organization "${ORG2.name}"`, meta: { orgName: ORG2.name }, createdAt: ago(24 * DAY) },
    { actor: admin.id, actorName: admin.name, actorRole: 'admin', action: 'user.suspend', entityType: 'User', entityId: String(ids.donorSuspended), description: 'Suspended donor account donor4@foodbridge.pk — reason: Sample record: listed food without complete preparation details after a warning.', meta: { targetRole: 'donor' }, createdAt: ago(6 * DAY) },
    { actor: admin.id, actorName: admin.name, actorRole: 'admin', action: 'org.reject', entityType: 'WelfareOrganization', entityId: String(organizations[3]._id), description: `Rejected organization "${organizations[3].orgName}" — The registration number could not be verified.`, meta: { orgName: organizations[3].orgName }, createdAt: ago(3 * DAY) },
    { actor: ids.donor1, actorName: 'Shahzain', actorRole: 'donor', action: 'donation.create', entityType: 'Donation', entityId: String(RD1._id), description: `Listed donation "Vegetable Pulao & Zeera Raita – 50 Servings"`, meta: {}, createdAt: ago(3 * HOUR) },
    { actor: ids.org2, actorName: 'Imran Qureshi', actorRole: 'welfare', action: 'request.create', entityType: 'DonationRequest', entityId: String(requests[0]._id), description: `Requested "Daal Chawal & Salad – 30 Servings" for ${ORG2.name}`, meta: {}, createdAt: ago(38 * MIN) },
    { actor: ids.donor1, actorName: 'Shahzain', actorRole: 'donor', action: 'donation.ready', entityType: 'Donation', entityId: String(RD1._id), description: `Marked "Vegetable Pulao & Zeera Raita – 50 Servings" ready for pickup`, meta: {}, createdAt: ago(25 * MIN) },
    { actor: ids.org1, actorName: 'Muhammad Ali', actorRole: 'welfare', action: 'pickup.verify', entityType: 'PickupVerification', entityId: String(PU1._id), description: `Verified pickup of "Whole Wheat Bread & Buns – 15 kg"`, meta: { method: 'code' }, createdAt: ago(1 * HOUR) },
    { actor: null, actorName: 'System', actorRole: 'system', action: 'seed.data', entityType: 'System', entityId: 'demo', description: 'Loaded sample demo data for FoodBridge (not real operational data)', meta: {}, createdAt: now },
  ].map((l) => ({ _id: oid(), ip: '', userAgent: 'seed-script', ...l, updatedAt: l.createdAt }));

  await ActivityLog.insertMany(logs, { timestamps: false });

  /* ------------------------------ Settings ------------------------------ */

  await Setting.insertMany(
    [
      {
        _id: oid(),
        key: 'platform',
        value: {
          contactEmail: 'hello@foodbridge.pk',
          contactPhone: '+92 21 3456 7890',
          supportHours: 'Monday to Saturday, 9:00 AM – 6:00 PM (PKT)',
          officeAddress: 'Shahrah-e-Faisal, Karachi, Pakistan',
          announcement: '',
        },
        createdAt: ago(60 * DAY),
        updatedAt: ago(60 * DAY),
      },
    ],
    { timestamps: false }
  );

  /* ------------------------------- Summary ------------------------------- */

  const counts = {
    users: await User.countDocuments(),
    donorProfiles: await DonorProfile.countDocuments(),
    organizations: await WelfareOrganization.countDocuments(),
    donations: await Donation.countDocuments(),
    requests: await DonationRequest.countDocuments(),
    pickupVerifications: await PickupVerification.countDocuments(),
    notifications: await Notification.countDocuments(),
    activityLogs: await ActivityLog.countDocuments(),
  };

  console.log('\nSAMPLE DATA LOADED (demo only, not real records):');
  console.log(`  users: ${counts.users} | organizations: ${counts.organizations} | donations: ${counts.donations} | requests: ${counts.requests} | pickup codes: ${counts.pickupVerifications}`);
  console.log('\nDemo accounts (documented in README.md):');
  console.log(`  Admin                ${DEMO.admin.email}            ${DEMO.admin.password}`);
  console.log(`  Donor (restaurant)   ${DEMO.donor.email}            ${DEMO.donor.password}`);
  console.log(`  Donor (bakery)       ${DEMO.donor2.email}           ${DEMO.donor2.password}`);
  console.log(`  Donor (household)    ${DEMO.donor3.email}           ${DEMO.donor3.password}`);
  console.log(`  Donor (suspended)    ${DEMO.donorSuspended.email}           ${DEMO.donorSuspended.password}`);
  console.log(`  Welfare (approved)   ${DEMO.orgApproved.email}            ${DEMO.orgApproved.password}`);
  console.log(`  Welfare (approved 2) ${DEMO.orgApproved2.email}           ${DEMO.orgApproved2.password}`);
  console.log(`  Welfare (pending)    ${DEMO.orgPending.email}            ${DEMO.orgPending.password}`);
  console.log(`  Welfare (rejected)   ${DEMO.orgRejected.email}            ${DEMO.orgRejected.password}`);
  console.log('\nDemo pickup: log in as donar@gmail.com and open Pickup Status to see the active one-time code and QR for a ready donation.');
  console.log('Reminder: FoodBridge does not certify food safety. ' + SAFETY_DISCLAIMER + '\n');
}

main()
  .catch((error) => {
    console.error('\nSeed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
