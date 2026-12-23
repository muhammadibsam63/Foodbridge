// Deterministic fictional demo dataset for FoodBridge (pure data, no DB).
//
// buildDemoDataset(now) returns plain records with string `key` cross
// references (donorKey, organizationKey, donationKey, ...) that
// lib/demoSeed.js resolves to ObjectIds when writing to the isolated demo
// database. All dates are computed relative to `now`, so re-seeding always
// produces a fresh-looking presentation dataset (live donations in the
// future, completed history in the past) instead of one that has expired.
//
// Everything here is fictional: @demo.foodbridge.pk emails, clearly-demo
// 03xx-00000xx phone numbers, "Demo address:" locations and demo:true on
// every record. Lifecycle consistency is deliberate:
//   completed      = approved->completed request + used (verified) pickup
//                    + delivered volunteer assignment + distribution(s)
//   picked_up      = verified pickup + delivered assignment, distribution
//                    not recorded yet
//   ready_for_pickup = approved request + active pickup code, future window
//   accepted       = approved request, no pickup code yet ("awaiting ready")
//   expired        = no verified pickup, no distribution, request expired
//   cancelled      = revoked pickup / cancelled assignment with a reason

import { AREA_MAP, categoryImage } from './constants.js';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

// Primary one-tap demo accounts. These emails must match
// components/demo/demoAccounts.js (login cards / demo guide).
export const DEMO_PRIMARY_ACCOUNTS = [
  { role: 'admin', email: 'admin@demo.foodbridge.pk' },
  { role: 'donor', email: 'donor@demo.foodbridge.pk' },
  { role: 'welfare', email: 'welfare@demo.foodbridge.pk' },
  { role: 'volunteer', email: 'volunteer@demo.foodbridge.pk' },
];

const ORG_SPECS = [
  { orgName: 'Al-Noor Community Kitchen', email: 'welfare@demo.foodbridge.pk', contactPerson: 'Muhammad Ali (Demo)', area: 'Clifton', capacityPerDay: 300, vehicleType: 'Van / Pickup' },
  { orgName: 'Hope Food Foundation', email: 'hope@demo.foodbridge.pk', contactPerson: 'Fatima Noor (Demo)', area: 'Gulshan-e-Iqbal', capacityPerDay: 250, vehicleType: 'Van / Pickup' },
  { orgName: 'Karachi Community Care', email: 'karachi-care@demo.foodbridge.pk', contactPerson: 'Ahmed Raza (Demo)', area: 'PECHS', capacityPerDay: 200, vehicleType: 'Car' },
  { orgName: 'Rahmat Food Network', email: 'rahmat@demo.foodbridge.pk', contactPerson: 'Shazia Bibi (Demo)', area: 'Saddar', capacityPerDay: 400, vehicleType: 'Truck' },
  { orgName: 'Helping Hands Foundation', email: 'helping-hands@demo.foodbridge.pk', contactPerson: 'Usman Ghani (Demo)', area: 'DHA (Defence)', capacityPerDay: 180, vehicleType: 'Car' },
  { orgName: 'Aman Welfare Society', email: 'aman@demo.foodbridge.pk', contactPerson: 'Rabia Khan (Demo)', area: 'North Nazimabad', capacityPerDay: 220, vehicleType: 'Van / Pickup' },
  { orgName: 'Food for Everyone', email: 'food-for-everyone@demo.foodbridge.pk', contactPerson: 'Danish Iqbal (Demo)', area: 'Korangi', capacityPerDay: 350, vehicleType: 'Rickshaw / Loader' },
  // Pending verification on purpose: the admin "approve an organization"
  // presentation scenario. It has no approved requests or assignments.
  { orgName: 'Community Relief Kitchen', email: 'relief-kitchen@demo.foodbridge.pk', contactPerson: 'Hira Shahid (Demo)', area: 'Gulistan-e-Johar', capacityPerDay: 150, vehicleType: 'Motorcycle', verificationStatus: 'pending' },
];

const DONOR_SPECS = [
  { name: 'Ayesha Rahman (Demo)', email: 'donor@demo.foodbridge.pk', donorType: 'Restaurant', business: 'Karachi Spice Kitchen (Demo)', area: 'Clifton' },
  { name: 'Bilal Ahmed (Demo)', email: 'donor2@demo.foodbridge.pk', donorType: 'Caterer', business: 'Bilal Catering Co. (Demo)', area: 'PECHS' },
  { name: 'Sana Tariq (Demo)', email: 'donor3@demo.foodbridge.pk', donorType: 'Household', business: 'Sana Tariq Household (Demo)', area: 'PECHS' },
  { name: 'Imran Sheikh (Demo)', email: 'donor4@demo.foodbridge.pk', donorType: 'Restaurant', business: "Imran's Dastarkhwan (Demo)", area: 'Saddar' },
  { name: 'Mahnoor Fatima (Demo)', email: 'donor5@demo.foodbridge.pk', donorType: 'Grocery Store', business: 'FreshMart DHA (Demo)', area: 'DHA (Defence)' },
  { name: 'Hassan Raza (Demo)', email: 'donor6@demo.foodbridge.pk', donorType: 'Hotel', business: 'Hassan Hotel & Banquet (Demo)', area: 'North Nazimabad' },
  { name: 'Zainab Ali (Demo)', email: 'donor7@demo.foodbridge.pk', donorType: 'Food Business', business: 'Zainab Foods (Demo)', area: 'Korangi' },
  { name: 'Omar Farooq (Demo)', email: 'donor8@demo.foodbridge.pk', donorType: 'Bakery', business: 'Omar Bakers (Demo)', area: 'Gulshan-e-Iqbal' },
];

const VOLUNTEER_SPECS = [
  { name: 'Ali Hamza (Demo)', email: 'volunteer@demo.foodbridge.pk', area: 'Clifton', vehicleType: 'Motorcycle' },
  { name: 'Maryam Aslam (Demo)', email: 'volunteer2@demo.foodbridge.pk', area: 'North Nazimabad', vehicleType: 'Car' },
  { name: 'Yusuf Khan (Demo)', email: 'volunteer3@demo.foodbridge.pk', area: 'Gulshan-e-Iqbal', vehicleType: 'Motorcycle' },
  { name: 'Noor Fatima (Demo)', email: 'volunteer4@demo.foodbridge.pk', area: 'DHA (Defence)', vehicleType: 'Car' },
  { name: 'Hamza Tariq (Demo)', email: 'volunteer5@demo.foodbridge.pk', area: 'PECHS', vehicleType: 'Motorcycle' },
  { name: 'Iqra Bano (Demo)', email: 'volunteer6@demo.foodbridge.pk', area: 'Korangi', vehicleType: 'Rickshaw / Loader' },
  { name: 'Saad Mehmood (Demo)', email: 'volunteer7@demo.foodbridge.pk', area: 'Saddar', vehicleType: 'Motorcycle' },
  // Pending approval on purpose (admin volunteer-approval scenario); no tasks.
  { name: 'Anaya Siddiqui (Demo)', email: 'volunteer8@demo.foodbridge.pk', area: 'Gulshan-e-Iqbal', vehicleType: 'None', status: 'pending' },
];

// title, category, quantity, unit, area, storage, donor (1-based), scenario,
// timing: daysAgo for completed, hoursAgo for picked_up,
// [windowStartOffsetH, windowEndOffsetH] for live/closed listings.
const DONATION_SPECS = [
  ['Chicken Biryani Trays – 80 Servings', 'cooked_meals', 80, 'servings', 'Clifton', 'hot_holding', 1, 'completed', 2, 1],
  ['Daal Chawal Family Packs – 60 Servings', 'cooked_meals', 60, 'servings', 'Gulshan-e-Iqbal', 'hot_holding', 2, 'completed', 4, 2],
  ['Vegetable Pulao & Raita – 50 Servings', 'cooked_meals', 50, 'servings', 'PECHS', 'refrigerated', 3, 'completed', 6, 3],
  ['Fresh Roti Bundles – 200 Pieces', 'bakery', 200, 'pieces', 'Saddar', 'ambient', 4, 'completed', 9, 4],
  ['Seasonal Fruit Crates – 40 kg', 'fruits', 40, 'kg', 'DHA (Defence)', 'ambient', 5, 'completed', 13, 5],
  ['Mixed Vegetable Sacks – 35 kg', 'fresh_produce', 35, 'kg', 'North Nazimabad', 'ambient', 6, 'completed', 18, 6],
  ['Packaged Grocery Hampers – 25 Packs', 'packaged_groceries', 25, 'packs', 'Korangi', 'ambient', 7, 'completed', 24, 7],
  ['Bakery Surplus Boxes – 18 Boxes', 'bakery', 18, 'boxes', 'Gulshan-e-Iqbal', 'ambient', 8, 'completed', 31, 1],
  ['Chicken Pulao Deg – 100 Servings', 'cooked_meals', 100, 'servings', 'Clifton', 'hot_holding', 1, 'completed', 38, 2],
  ['Rice & Lentil Meal Boxes – 70 Servings', 'cooked_meals', 70, 'servings', 'Saddar', 'refrigerated', 2, 'completed', 45, 3],
  ['Fresh Bread & Buns – 120 Pieces', 'bakery', 120, 'pieces', 'PECHS', 'ambient', 3, 'completed', 52, 4],
  ['Beef Biryani Pots – 90 Servings', 'cooked_meals', 90, 'servings', 'Clifton', 'hot_holding', 1, 'picked_up', 3, 1],
  ['Vegetable Biryani – 55 Servings', 'cooked_meals', 55, 'servings', 'Gulshan-e-Iqbal', 'hot_holding', 4, 'picked_up', 5, 5],
  ['Chicken Biryani – 75 Servings', 'cooked_meals', 75, 'servings', 'Clifton', 'hot_holding', 1, 'ready_for_pickup', [-1, 5], 1],
  ['Daal Chawal – 45 Servings', 'cooked_meals', 45, 'servings', 'North Nazimabad', 'hot_holding', 6, 'ready_for_pickup', [-2, 4], 6],
  ['Fruit & Bakery Assortment – 30 Boxes', 'bakery', 30, 'boxes', 'DHA (Defence)', 'ambient', 5, 'ready_for_pickup', [0, 6], 7],
  ['Pulao & Salad Trays – 65 Servings', 'cooked_meals', 65, 'servings', 'PECHS', 'refrigerated', 3, 'accepted', [3, 9], 3],
  ['Packaged Rice Meals – 40 Packs', 'packaged_groceries', 40, 'packs', 'Korangi', 'ambient', 7, 'accepted', [5, 11], 4],
  ['Fresh Vegetables – 28 kg', 'fresh_produce', 28, 'kg', 'Gulshan-e-Iqbal', 'ambient', 8, 'available', [2, 10], null],
  ['Chicken Biryani Family Packs – 48 Servings', 'cooked_meals', 48, 'servings', 'Clifton', 'hot_holding', 1, 'available', [4, 12], null],
  ['Bakery Items – 60 Pieces', 'bakery', 60, 'pieces', 'Saddar', 'ambient', 4, 'available', [1, 7], null],
  ['Seasonal Fruits – 22 kg', 'fruits', 22, 'kg', 'DHA (Defence)', 'ambient', 5, 'available', [6, 18], null],
  ['Daal Chawal – 38 Servings', 'cooked_meals', 38, 'servings', 'North Nazimabad', 'hot_holding', 6, 'requested', [3, 11], null],
  ['Vegetable Pulao – 52 Servings', 'cooked_meals', 52, 'servings', 'PECHS', 'refrigerated', 2, 'requested', [5, 13], null],
  ['Catering Surplus Trays – 30 Servings', 'cooked_meals', 30, 'servings', 'Clifton', 'refrigerated', 1, 'draft', [20, 32], null],
  ['Samosa & Pakora Platters – 25 Servings', 'cooked_meals', 25, 'servings', 'Saddar', 'ambient', 4, 'expired', [-50, -42], 4],
  ['Cooked Rice Meals – 36 Servings', 'cooked_meals', 36, 'servings', 'Korangi', 'refrigerated', 7, 'expired', [-74, -66], 7],
  ['Fresh Fruit Chaat – 20 Servings', 'fruits', 20, 'servings', 'Gulshan-e-Iqbal', 'refrigerated', 8, 'expired', [-98, -90], null],
  ['Fruit Chaat & Juices – 24 Servings', 'fruits', 24, 'servings', 'Clifton', 'refrigerated', 2, 'cancelled', [-30, -18], 2],
  ['Homemade Pickle Boxes – 8 Boxes', 'packaged_groceries', 8, 'boxes', 'PECHS', 'ambient', 3, 'rejected', [-96, -84], null],
];

const CATEGORY_DESCRIPTIONS = {
  cooked_meals: 'Freshly cooked surplus meals, packed in covered trays and kept at a safe holding temperature for collection.',
  bakery: 'Same-day bakery surplus, packed in clean boxes and stored covered at room temperature.',
  fresh_produce: 'Fresh vegetables sorted and packed in sacks, suitable for community kitchen cooking.',
  fruits: 'Seasonal fruit, hand-sorted and packed in crates for distribution to families.',
  packaged_groceries: 'Sealed packaged food with intact packaging, stored dry at room temperature.',
};

export function buildDemoDataset(nowInput = new Date()) {
  const now = new Date(nowInput);
  const t = now.getTime();
  const at = (offsetMs) => new Date(t + offsetMs);
  let phoneSeq = 0;
  const phone = () => `0300-00000${String(++phoneSeq).padStart(2, '0')}`; // fictional demo numbers

  const users = [];
  const donorProfiles = [];
  const organizations = [];
  const volunteerProfiles = [];

  users.push({
    key: 'admin', name: 'FoodBridge Demo Admin', email: 'admin@demo.foodbridge.pk',
    role: 'admin', status: 'active', emailVerified: true, demo: true,
    createdAt: at(-180 * DAY), updatedAt: at(-180 * DAY),
  });

  DONOR_SPECS.forEach((spec, i) => {
    const key = `donor${i + 1}`;
    const createdAt = at(-(150 - i * 9) * DAY);
    users.push({
      key, name: spec.name, email: spec.email, role: 'donor', status: 'active',
      emailVerified: true, demo: true, createdAt, updatedAt: createdAt,
    });
    const coords = AREA_MAP[spec.area] || {};
    donorProfiles.push({
      key: `donorProfile${i + 1}`, userKey: key, donorType: spec.donorType, phone: phone(),
      address: `Demo address: ${spec.business}, ${spec.area}, Karachi`, area: spec.area,
      city: 'Karachi', lat: coords.lat ?? null, lng: coords.lng ?? null,
      bio: `Fictional demo donor profile for ${spec.business}. Surplus food is listed for welfare organizations in Karachi.`,
      demo: true, createdAt, updatedAt: createdAt,
    });
  });

  ORG_SPECS.forEach((spec, i) => {
    const key = `org${i + 1}`;
    const createdAt = at(-(170 - i * 11) * DAY);
    const verificationStatus = spec.verificationStatus || 'approved';
    users.push({
      key, name: spec.contactPerson, email: spec.email, role: 'welfare', status: 'active',
      emailVerified: true, demo: true, createdAt, updatedAt: createdAt,
    });
    const coords = AREA_MAP[spec.area] || {};
    organizations.push({
      key: `organization${i + 1}`, userKey: key, orgName: spec.orgName,
      regNumber: `DEMO-KHI-WO-${1001 + i}`, contactPerson: spec.contactPerson, phone: phone(),
      website: '',
      description: `Fictional demo organization. ${spec.orgName} collects surplus food from donors in ${spec.area} and distributes meals to families in Karachi.`,
      address: `Demo address: ${spec.orgName}, ${spec.area}, Karachi`, area: spec.area,
      city: 'Karachi', lat: coords.lat ?? null, lng: coords.lng ?? null,
      capacityPerDay: spec.capacityPerDay,
      foodTypes: ['cooked_meals', 'bakery', 'fresh_produce', 'fruits', 'packaged_groceries'],
      vehicleType: spec.vehicleType, documents: [], verificationStatus,
      verificationNote: verificationStatus === 'approved' ? 'Approved demo organization.' : '',
      reviewedByKey: verificationStatus === 'approved' ? 'admin' : null,
      reviewedAt: verificationStatus === 'approved' ? at(-(160 - i * 11) * DAY) : null,
      submittedAt: createdAt, demo: true, createdAt, updatedAt: createdAt,
    });
  });

  VOLUNTEER_SPECS.forEach((spec, i) => {
    const key = `vol${i + 1}`;
    const createdAt = at(-(140 - i * 8) * DAY);
    const status = spec.status || 'approved';
    users.push({
      key, name: spec.name, email: spec.email, role: 'volunteer', status: 'active',
      emailVerified: true, demo: true, createdAt, updatedAt: createdAt,
    });
    volunteerProfiles.push({
      key: `volunteerProfile${i + 1}`, userKey: key, phone: phone(), area: spec.area,
      city: 'Karachi', address: `Demo address: ${spec.area}, Karachi`,
      vehicleType: spec.vehicleType, availability: 'Weekdays and weekends (demo)',
      skills: ['Food collection', 'Route planning'],
      bio: 'Fictional demo volunteer who collects surplus food from donors and delivers it to welfare organizations.',
      status, reviewNote: status === 'approved' ? 'Approved demo volunteer.' : '',
      reviewedByKey: status === 'approved' ? 'admin' : null,
      reviewedAt: status === 'approved' ? at(-(130 - i * 8) * DAY) : null,
      submittedAt: createdAt, demo: true, createdAt, updatedAt: createdAt,
    });
  });

  const orgByKey = Object.fromEntries(organizations.map((o) => [o.key.replace('organization', 'org'), o]));
  const donations = [];
  const requests = [];
  const pickups = [];
  const assignments = [];
  const distributions = [];
  const notifications = [];
  const activityLogs = [];
  let seq = 0;
  const nextKey = (prefix) => `${prefix}${++seq}`;

  const addNotification = (userKey, type, title, message, link, when, read = false) => {
    notifications.push({
      key: nextKey('notification'), userKey, type, title, message, link,
      read, readAt: read ? new Date(when.getTime() + HOUR) : null,
      demo: true, createdAt: when, updatedAt: when,
    });
  };
  const addActivity = (actorKey, actorName, actorRole, action, entityType, entityKey, description, when) => {
    activityLogs.push({
      key: nextKey('activity'), actorKey, actorName, actorRole, action, entityType, entityKey,
      description, meta: { demo: true }, ip: '', userAgent: 'FoodBridge demo seed',
      demo: true, createdAt: when, updatedAt: when,
    });
  };
  const userName = (key) => users.find((u) => u.key === key)?.name || 'Demo user';

  DONATION_SPECS.forEach((spec, index) => {
    const [title, category, quantity, quantityUnit, area, storageConditions, donorIdx, scenario, timing, orgIdx] = spec;
    const n = index + 1;
    const donationKey = `donation${n}`;
    const donorKey = `donor${donorIdx}`;
    const donorSpec = DONOR_SPECS[donorIdx - 1];
    const orgKey = orgIdx ? `org${orgIdx}` : null;
    const coords = AREA_MAP[area] || {};

    // --- timeline per scenario (all relative to `now`) ---
    let createdAt; let preparationAt; let windowStart; let windowEnd;
    let acceptedAt = null; let readyAt = null; let pickedUpAt = null;
    let completedAt = null; let cancelledAt = null; let expiredAt = null;
    if (scenario === 'completed') {
      const pickup = at(-timing * DAY);
      createdAt = new Date(pickup.getTime() - 30 * HOUR);
      preparationAt = new Date(pickup.getTime() - 8 * HOUR);
      windowStart = new Date(pickup.getTime() - 4 * HOUR);
      windowEnd = new Date(pickup.getTime() + 4 * HOUR);
      acceptedAt = new Date(pickup.getTime() - 18 * HOUR);
      readyAt = new Date(pickup.getTime() - 6 * HOUR);
      pickedUpAt = pickup;
      completedAt = new Date(pickup.getTime() + 6 * HOUR);
    } else if (scenario === 'picked_up') {
      pickedUpAt = at(-timing * HOUR);
      createdAt = new Date(pickedUpAt.getTime() - 30 * HOUR);
      preparationAt = new Date(pickedUpAt.getTime() - 9 * HOUR);
      windowStart = new Date(pickedUpAt.getTime() - 3 * HOUR);
      windowEnd = new Date(pickedUpAt.getTime() + 5 * HOUR);
      acceptedAt = new Date(pickedUpAt.getTime() - 20 * HOUR);
      readyAt = new Date(pickedUpAt.getTime() - 5 * HOUR);
    } else {
      windowStart = at(timing[0] * HOUR);
      windowEnd = at(timing[1] * HOUR);
      createdAt = new Date(Math.min(windowStart.getTime() - 20 * HOUR, t - 26 * HOUR));
      preparationAt = new Date(Math.min(windowStart.getTime() - 6 * HOUR, t - HOUR));
      if (scenario === 'ready_for_pickup') {
        acceptedAt = at(-10 * HOUR);
        readyAt = at(-HOUR);
      } else if (scenario === 'accepted') {
        acceptedAt = at(-6 * HOUR);
      } else if (scenario === 'expired') {
        // Donation 26 was accepted/ready then missed the grace window;
        // the others were never collected as available listings.
        if (n === 26) {
          acceptedAt = new Date(windowStart.getTime() - 10 * HOUR);
          readyAt = new Date(windowStart.getTime() - 2 * HOUR);
          expiredAt = new Date(windowEnd.getTime() + 12 * HOUR);
        } else {
          expiredAt = windowEnd;
        }
      } else if (scenario === 'cancelled') {
        acceptedAt = new Date(windowStart.getTime() - 12 * HOUR);
        readyAt = new Date(windowStart.getTime() - 4 * HOUR);
        cancelledAt = at(-20 * HOUR);
      }
    }

    const acceptedFamily = ['completed', 'picked_up', 'ready_for_pickup', 'accepted'].includes(scenario);
    const donation = {
      key: donationKey, donorKey, title, category,
      description: `Demo listing: ${CATEGORY_DESCRIPTIONS[category] || CATEGORY_DESCRIPTIONS.cooked_meals}`,
      descriptionAiGenerated: false, quantity, quantityUnit,
      quantityRemaining: acceptedFamily ? 0 : quantity,
      preparationAt, pickupWindowStart: windowStart, pickupWindowEnd: windowEnd,
      storageConditions, imageUrl: categoryImage(category),
      pickupAddress: `Demo address: ${donorSpec.business}, ${area}, Karachi`,
      pickupArea: area, city: 'Karachi', lat: coords.lat ?? null, lng: coords.lng ?? null,
      location: coords.lat ? { type: 'Point', coordinates: [coords.lng, coords.lat] } : undefined,
      specialInstructions: 'Demo listing: please bring clean containers and arrive inside the pickup window.',
      safetyAcknowledged: true, status: scenario,
      acceptedRequestKey: null, acceptedOrganizationKey: null,
      publishedAt: scenario === 'draft' ? null : createdAt,
      acceptedAt, readyAt, pickedUpAt, completedAt, cancelledAt, expiredAt,
      moderationNote: scenario === 'rejected'
        ? 'Demo moderation note: listing did not include enough preparation and storage information.'
        : '',
      demo: true, createdAt,
      updatedAt: completedAt || cancelledAt || expiredAt || pickedUpAt || readyAt || acceptedAt || createdAt,
    };
    donations.push(donation);

    const addRequest = (reqOrgIdx, status, overrides = {}) => {
      const reqOrgKey = `org${reqOrgIdx}`;
      const org = orgByKey[reqOrgKey];
      const request = {
        key: nextKey('request'), donationKey, donorKey, organizationKey: reqOrgKey,
        organizationName: org.orgName,
        requestedQuantity: overrides.requestedQuantity ?? quantity,
        collectionNotes: 'Demo collection plan: pickup inside the agreed window.',
        pickupContactName: org.contactPerson, pickupContactPhone: org.phone,
        vehicleType: org.vehicleType, status,
        donorResponseNote: overrides.donorResponseNote ?? '',
        respondedAt: overrides.respondedAt ?? null,
        readyAt: overrides.readyAt ?? null,
        pickedUpAt: overrides.pickedUpAt ?? null,
        completedAt: overrides.completedAt ?? null,
        distributionNotes: overrides.distributionNotes ?? '',
        distributedCount: overrides.distributedCount ?? null,
        demo: true,
        createdAt: overrides.createdAt ?? new Date(createdAt.getTime() + 2 * HOUR),
        updatedAt: overrides.updatedAt ?? overrides.respondedAt ?? createdAt,
      };
      requests.push(request);
      return request;
    };

    const addPickup = (request, status, issuedAt, expiresAt, usedAt = null) => {
      const pickup = {
        key: nextKey('pickup'), donationKey, requestKey: request.key, donorKey,
        organizationKey: request.organizationKey,
        code: String(100000 + n * 137).slice(0, 6),
        token: `demo-pickup-token-${donationKey}`,
        status, issuedAt, expiresAt, usedAt,
        verifiedByKey: usedAt ? request.organizationKey : null,
        method: n % 2 === 0 ? 'qr' : 'code',
        demo: true, createdAt: issuedAt, updatedAt: usedAt || issuedAt,
      };
      pickups.push(pickup);
      return pickup;
    };

    const addAssignment = (request, volIdx, status, assignedAt, cancelReason = '') => {
      const volunteerKey = `vol${volIdx}`;
      const history = [{ status: 'assigned', at: assignedAt, byKey: request.organizationKey, byRole: 'welfare', note: 'Demo assignment created.' }];
      const stamps = { acceptedAt: null, onTheWayAt: null, arrivedAt: null, collectedAt: null, deliveredAt: null, cancelledAt: null };
      const progression = ['accepted', 'on_the_way', 'arrived', 'collected', 'delivered'];
      if (status === 'cancelled') {
        stamps.cancelledAt = new Date(assignedAt.getTime() + 2 * HOUR);
        history.push({ status: 'cancelled', at: stamps.cancelledAt, byKey: volunteerKey, byRole: 'volunteer', note: cancelReason });
      } else {
        const upto = status === 'assigned' ? -1 : progression.indexOf(status);
        progression.slice(0, upto + 1).forEach((step, i) => {
          const when = new Date(assignedAt.getTime() + (i + 1) * HOUR);
          stamps[`${step === 'on_the_way' ? 'onTheWay' : step}At`] = when;
          history.push({ status: step, at: when, byKey: volunteerKey, byRole: 'volunteer', note: '' });
        });
      }
      const assignment = {
        key: nextKey('assignment'), requestKey: request.key, donationKey, donorKey,
        organizationKey: request.organizationKey, volunteerKey,
        assignedByKey: request.organizationKey, status,
        notes: 'Demo task: collect from the donor and deliver to the organization.',
        history, ...stamps,
        cancelledByKey: status === 'cancelled' ? volunteerKey : null,
        cancelReason, demo: true, createdAt: assignedAt,
        updatedAt: history[history.length - 1].at,
      };
      assignments.push(assignment);
      return assignment;
    };

    if (acceptedFamily) {
      const request = addRequest(orgIdx, scenario === 'completed' ? 'completed' : 'approved', {
        donorResponseNote: 'Approved (demo). Please collect during the pickup window.',
        respondedAt: acceptedAt, readyAt, pickedUpAt, completedAt,
        distributionNotes: scenario === 'completed' ? `Demo distribution by ${orgByKey[orgKey].orgName} in ${orgByKey[orgKey].area}.` : '',
        distributedCount: scenario === 'completed' ? Math.round(quantity * (quantityUnit === 'servings' ? 1 : 2.5)) : null,
        updatedAt: completedAt || pickedUpAt || readyAt || acceptedAt,
      });
      donation.acceptedRequestKey = request.key;
      donation.acceptedOrganizationKey = orgKey;
      const volIdx = ((n - 1) % 7) + 1; // approved volunteers only (1-7)

      if (scenario === 'completed' || scenario === 'picked_up') {
        addPickup(request, 'used', readyAt, new Date(windowEnd.getTime() + 12 * HOUR), pickedUpAt);
        addAssignment(request, volIdx, 'delivered', new Date(pickedUpAt.getTime() - 5 * HOUR)); // delivered at pickup verification time
        addNotification(donorKey, 'pickup_verified', 'Pickup verified (demo)',
          `${orgByKey[orgKey].orgName} collected "${title}" and the pickup was verified.`, '/donor/pickups', pickedUpAt, true);
        addActivity(orgKey, userName(orgKey), 'welfare', 'pickup.verify', 'Donation', donationKey,
          `${orgByKey[orgKey].orgName} verified pickup of "${title}" (demo).`, pickedUpAt);
      }
      if (scenario === 'completed') {
        const beneficiaries = request.distributedCount;
        const split = [1, 9].includes(n); // two partial-distribution examples
        const firstQty = split ? Math.round(quantity * 0.6) : quantity;
        distributions.push({
          key: nextKey('distribution'), donationKey, requestKey: request.key,
          organizationKey: orgKey, recordedByKey: orgKey,
          quantityDistributed: firstQty, quantityUnit,
          beneficiaries: split ? Math.round(beneficiaries * 0.6) : beneficiaries,
          location: `Demo distribution point: ${orgByKey[orgKey].orgName}, ${orgByKey[orgKey].area}, Karachi`,
          area: orgByKey[orgKey].area, method: 'community_kitchen',
          notes: 'Demo distribution recorded for the presentation dataset.', evidenceUrl: '',
          distributedAt: new Date(pickedUpAt.getTime() + 2 * HOUR),
          demo: true, createdAt: new Date(pickedUpAt.getTime() + 2 * HOUR),
          updatedAt: new Date(pickedUpAt.getTime() + 2 * HOUR),
        });
        if (split) {
          distributions.push({
            key: nextKey('distribution'), donationKey, requestKey: request.key,
            organizationKey: orgKey, recordedByKey: orgKey,
            quantityDistributed: quantity - firstQty, quantityUnit,
            beneficiaries: beneficiaries - Math.round(beneficiaries * 0.6),
            location: `Demo distribution point: ${orgByKey[orgKey].area}, Karachi`,
            area: orgByKey[orgKey].area, method: 'door_to_door',
            notes: 'Demo partial distribution (second event).', evidenceUrl: '',
            distributedAt: new Date(pickedUpAt.getTime() + 5 * HOUR),
            demo: true, createdAt: new Date(pickedUpAt.getTime() + 5 * HOUR),
            updatedAt: new Date(pickedUpAt.getTime() + 5 * HOUR),
          });
        }
        addNotification(orgKey, 'donation_completed', 'Donation completed (demo)',
          `Distribution recorded for "${title}". Thank you for rescuing this food.`, '/welfare/distribution', completedAt, true);
        addActivity(orgKey, userName(orgKey), 'welfare', 'distribution.recorded', 'Donation', donationKey,
          `${orgByKey[orgKey].orgName} recorded distribution of "${title}" (demo).`, completedAt);
      }
      if (scenario === 'ready_for_pickup') {
        addPickup(request, 'active', readyAt, new Date(windowEnd.getTime() + 2 * HOUR));
        addNotification(orgKey, 'pickup_ready', 'Donation ready for pickup (demo)',
          `"${title}" is ready for pickup in ${area}. Enter the donor's 6-digit code at handover.`, '/welfare/pickups', readyAt);
        if (n === 14) addAssignment(request, 1, 'on_the_way', at(-3 * HOUR)); // showcase volunteer task
        if (n === 15) {
          // Cancelled pickup scenario, then reassigned to another volunteer.
          addAssignment(request, 3, 'cancelled', at(-8 * HOUR),
            'Demo cancellation: volunteer vehicle broke down, task reassigned.');
          addAssignment(request, 2, 'accepted', at(-5 * HOUR));
        }
        if (n === 16) addAssignment(request, 4, 'assigned', at(-2 * HOUR));
      }
      if (scenario === 'accepted') {
        addNotification(orgKey, 'request_accepted', 'Request accepted (demo)',
          `Your request for "${title}" was accepted. The donor will mark it ready for pickup.`, '/welfare/requests', acceptedAt);
        if (n === 17) addAssignment(request, 5, 'assigned', at(-4 * HOUR));
        // Donation 18 intentionally has no assignment yet.
      }
    } else if (scenario === 'requested') {
      const pendingOrgs = n === 23 ? [6, 3] : [5, 1];
      pendingOrgs.forEach((pendingOrgIdx) => {
        const request = addRequest(pendingOrgIdx, 'pending', {
          requestedQuantity: Math.max(1, Math.round(quantity * 0.8)),
          createdAt: at(-3 * HOUR), updatedAt: at(-3 * HOUR),
        });
        addNotification(donorKey, 'request_new', 'New food request (demo)',
          `${orgByKey[`org${pendingOrgIdx}`].orgName} requested "${title}".`, '/donor/requests', request.createdAt);
      });
      if (n === 24) {
        addRequest(7, 'cancelled', {
          donorResponseNote: 'Demo: organization cancelled because its vehicle was unavailable.',
          respondedAt: at(-2 * HOUR), createdAt: at(-6 * HOUR), updatedAt: at(-2 * HOUR),
        });
      }
    } else if (scenario === 'available' && n === 20) {
      addRequest(2, 'rejected', {
        donorResponseNote: 'Demo: donor could not confirm the collection time, so this request was declined.',
        respondedAt: at(-2 * HOUR), createdAt: at(-7 * HOUR), updatedAt: at(-2 * HOUR),
      });
    } else if (scenario === 'expired') {
      if (orgIdx) {
        const request = addRequest(orgIdx, 'expired', {
          donorResponseNote: 'The pickup window ended before pickup.',
          respondedAt: expiredAt, readyAt, createdAt: new Date(createdAt.getTime() + 2 * HOUR),
          updatedAt: expiredAt,
        });
        if (n === 26) {
          // Code was issued but never verified; it expired with the window.
          addPickup(request, 'expired', readyAt, new Date(windowEnd.getTime() + 12 * HOUR));
        }
      }
      addNotification(donorKey, 'donation_expired', 'Donation expired (demo)',
        `"${title}" expired because its pickup window ended.`, '/donor/history', expiredAt, true);
    } else if (scenario === 'cancelled') {
      const request = addRequest(orgIdx, 'cancelled', {
        donorResponseNote: 'Demo: donor cancelled this listing before pickup.',
        respondedAt: cancelledAt, readyAt, updatedAt: cancelledAt,
      });
      addPickup(request, 'revoked', readyAt, new Date(windowEnd.getTime() + 12 * HOUR));
      addNotification(orgKey, 'donation_cancelled', 'Donation cancelled (demo)',
        `"${title}" was cancelled by the donor before pickup.`, '/welfare/requests', cancelledAt, true);
    }

    if (scenario !== 'draft') {
      addActivity(donorKey, userName(donorKey), 'donor', 'donation.created', 'Donation', donationKey,
        `${userName(donorKey)} listed "${title}" in ${area} (demo).`, createdAt);
    }
  });

  addNotification('admin', 'org_verification', 'Organization awaiting verification (demo)',
    'Community Relief Kitchen submitted its profile and is awaiting verification.', '/admin/organizations', at(-2 * DAY));
  addNotification('vol1', 'system', 'New collection task (demo)',
    'You are on the way to collect "Chicken Biryani – 75 Servings" from Clifton.', '/volunteer', at(-HOUR));
  addActivity('org8', userName('org8'), 'welfare', 'org.submitted', 'WelfareOrganization', 'organization8',
    'Community Relief Kitchen submitted its organization profile (demo).', at(-2 * DAY));
  addActivity('admin', userName('admin'), 'admin', 'demo.seeded', 'System', '',
    'Demo dataset seeded into the isolated demo database.', now);

  return {
    generatedAt: now,
    users, donorProfiles, organizations, volunteerProfiles,
    donations, requests, pickups, assignments, distributions,
    notifications, activityLogs,
  };
}

export function demoDatasetCounts(dataset) {
  return {
    users: dataset.users.length,
    donors: dataset.users.filter((u) => u.role === 'donor').length,
    organizations: dataset.organizations.length,
    volunteers: dataset.users.filter((u) => u.role === 'volunteer').length,
    donorProfiles: dataset.donorProfiles.length,
    volunteerProfiles: dataset.volunteerProfiles.length,
    donations: dataset.donations.length,
    requests: dataset.requests.length,
    pickups: dataset.pickups.length,
    assignments: dataset.assignments.length,
    distributions: dataset.distributions.length,
    notifications: dataset.notifications.length,
    activityLogs: dataset.activityLogs.length,
  };
}
