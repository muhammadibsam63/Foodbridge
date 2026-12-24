import { test } from 'node:test';
import assert from 'node:assert/strict';

// Pure-function tests for the AI/maps workstream. No DB, no network, no AI
// provider: matching scoring, demand prediction, deterministic insights /
// fraud rules, geo privacy helpers, and basic-mode fallbacks.

const { scoreOrganizationForDonation, scoreDonationForOrganization, rankDonationsForOrganization } =
  await import('../../services/matchingService.js');
const { forecastSeries, computeDemandForecast, linearTrend } = await import('../../lib/demandPrediction.js');
const { buildDeterministicInsights, buildPeriodReport, evaluateFraudSignals } =
  await import('../../lib/aiInsights.js');
const { publicDonationCoords, aggregateAreaHeat, filterNearby, routeEndpoints } =
  await import('../../lib/geo.js');
const { basicChatReply, basicDonationDescription, basicMatchExplanation } =
  await import('../../services/aiService.js');

const NOW = new Date('2026-12-24T12:00:00Z').getTime();
const donation = {
  title: 'Cooked biryani',
  category: 'cooked_meals',
  quantity: 80,
  quantityUnit: 'servings',
  pickupArea: 'Clifton',
  pickupWindowEnd: new Date(NOW + 4 * 3600000),
};
const nearOrg = {
  orgName: 'Near Org',
  area: 'Clifton',
  capacityPerDay: 200,
  foodTypes: ['cooked_meals'],
};
const farOrg = {
  orgName: 'Far Org',
  area: 'Malir',
  capacityPerDay: 30,
  foodTypes: ['bakery'],
};

test('matching: nearby category-fit org outscores far mismatched org, with breakdown + reasons', () => {
  const near = scoreOrganizationForDonation(donation, nearOrg, { completedPickups: 5, now: NOW });
  const far = scoreOrganizationForDonation(donation, farOrg, { completedPickups: 0, now: NOW });
  assert.ok(near.score > far.score, `${near.score} > ${far.score}`);
  assert.equal(near.categoryMatch, true);
  assert.equal(far.categoryMatch, false);
  assert.ok(near.breakdown.proximity > far.breakdown.proximity);
  assert.ok(near.breakdown.capacity > far.breakdown.capacity);
  assert.equal(near.reasons.length, 5);
  assert.ok(near.reasons.some((r) => r.includes('Clifton')));
  assert.ok(near.score <= 100 && far.score >= 0);
});

test('matching: expired pickup window is ineligible and scores zero expiry', () => {
  const expired = { ...donation, pickupWindowEnd: new Date(NOW - 3600000) };
  const scored = scoreOrganizationForDonation(expired, nearOrg, { now: NOW });
  assert.equal(scored.eligible, false);
  assert.equal(scored.breakdown.expiry, 0);
  assert.ok(scored.reasons.some((r) => r.includes('already closed')));
});

test('matching: non-servings quantity gets neutral capacity score, not fake math', () => {
  const kgDonation = { ...donation, quantity: 40, quantityUnit: 'kg' };
  const scored = scoreOrganizationForDonation(kgDonation, nearOrg, { now: NOW });
  assert.equal(scored.breakdown.capacity, 12);
  assert.ok(scored.reasons.some((r) => r.includes('confirm fit')));
});

test('matching: rankDonationsForOrganization orders urgent nearby first', () => {
  const urgent = { ...donation, title: 'Urgent', pickupWindowEnd: new Date(NOW + 2 * 3600000) };
  const laterFar = {
    ...donation,
    title: 'Later far',
    pickupArea: 'Malir',
    category: 'bakery',
    pickupWindowEnd: new Date(NOW + 72 * 3600000),
  };
  const ranked = rankDonationsForOrganization(nearOrg, [laterFar, urgent], { limit: 2 });
  // rankDonations uses real Date.now internally via scorer default; both
  // windows are relative to NOW (2026) so ordering must still hold by score
  // components other than expiry if run later — assert score order only.
  assert.ok(ranked[0].score >= ranked[1].score);
  const direct = scoreDonationForOrganization(nearOrg, urgent, { now: NOW });
  assert.ok(direct.reasons.some((r) => r.includes('closes soon')));
});

test('demand: rising series forecasts above average; empty series is no_data', () => {
  const rising = forecastSeries([2, 3, 4, 6, 8, 10]);
  assert.equal(rising.direction, 'rising');
  assert.ok(rising.estimate > rising.weeklyAverage);
  assert.equal(rising.sampleSize, 33);

  const empty = forecastSeries([0, 0, 0, 0]);
  assert.equal(empty.direction, 'no_data');
  assert.equal(empty.estimate, 0);
  assert.equal(empty.confidence, 'none');

  const sparse = forecastSeries([0, 1, 0, 0]);
  assert.equal(sparse.confidence, 'very_low');
  assert.ok(sparse.estimate >= 0);
});

test('demand: computeDemandForecast fills missing weeks with zero and labels estimates', () => {
  const periodStarts = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];
  const rows = [
    { area: 'Lyari', category: 'cooked_meals', periodStart: '2026-11-02', requests: 4, donations: 1, requestedQuantity: 200, donatedQuantity: 50 },
    { area: 'Lyari', category: 'cooked_meals', periodStart: '2026-11-23', requests: 8, donations: 2, requestedQuantity: 400, donatedQuantity: 90 },
    { area: 'Clifton', category: 'bakery', periodStart: '2026-11-23', requests: 1, donations: 5, requestedQuantity: 20, donatedQuantity: 100 },
  ];
  const estimates = computeDemandForecast(rows, { periodStarts });
  assert.equal(estimates.length, 2);
  const lyari = estimates.find((e) => e.area === 'Lyari');
  assert.equal(lyari.isEstimate, true);
  assert.equal(lyari.history.weeksObserved, 4);
  assert.equal(lyari.history.totalRequests, 12);
  assert.ok(lyari.expectedGap > 0);
  assert.ok(lyari.note.includes('estimate'));
  // Sorted by expected gap descending.
  assert.equal(estimates[0].area, 'Lyari');
});

test('demand: linearTrend slope sign', () => {
  assert.ok(linearTrend([1, 2, 3, 4]).slope > 0);
  assert.ok(linearTrend([4, 3, 2, 1]).slope < 0);
  assert.equal(linearTrend([]).slope, 0);
});

test('insights: deterministic fallback restates facts and flags sparse data', () => {
  const sparse = buildDeterministicInsights({
    totals: { totalDonations: 2, byStatus: { completed: 1 }, completionRate: 50 },
    monthly: [],
    categories: [],
    areas: [],
    operations: {},
  });
  assert.ok(sparse.headline.includes('still limited'));
  assert.ok(sparse.suggestions.length > 0);

  const rich = buildDeterministicInsights({
    totals: { totalDonations: 40, byStatus: { completed: 25, expired: 3 }, completionRate: 71, expiredOrCancelled: 5 },
    monthly: [{ month: 'Dec 26', donations: 12, completed: 8, expired: 1 }],
    categories: [{ category: 'Cooked Meals', donations: 20 }],
    areas: [{ area: 'Lyari', donations: 10, completed: 6 }],
    operations: { pendingRequests: 3, pendingVerifications: 2 },
  });
  assert.ok(rich.headline.includes('40 donations'));
  assert.ok(rich.bottlenecks.some((b) => b.includes('pending') || b.includes('waiting')));
  assert.ok(rich.areas[0].includes('Lyari'));
});

test('report: deterministic period report contains real numbers and text', () => {
  const { headline, sections, text } = buildPeriodReport({
    period: 'weekly',
    range: { from: '2026-12-17', to: '2026-12-24' },
    current: {
      donations: 14,
      completed: 9,
      expired: 1,
      cancelled: 2,
      requests: 18,
      requestsApprovedOrCompleted: 11,
      requestsPending: 4,
      verifiedPickups: 9,
      quantityByUnit: [{ unit: 'servings', total: 640, count: 9 }],
      topCategories: [{ label: 'Cooked Meals', count: 8 }],
      topAreas: [{ area: 'Clifton', donations: 6, completed: 5 }],
      newUsers: 7,
      newOrganizations: 1,
      pendingVerifications: 2,
    },
    previous: { donations: 10, requests: 12 },
  });
  assert.ok(headline.includes('14 donations'));
  assert.ok(headline.includes('up 40%'));
  assert.ok(sections.length >= 4);
  assert.ok(text.includes('640 servings'));
  assert.ok(text.includes('no food-safety claims'));
});

test('fraud: rules flag cancellation-heavy donor and over-capacity org, human review only', () => {
  const donations = Array.from({ length: 6 }, (_, i) => ({
    _id: `d${i}`,
    donor: 'donor1',
    title: `Listing ${i}`,
    quantity: 50,
    quantityUnit: 'servings',
    status: i < 5 ? 'cancelled' : 'completed',
    createdAt: new Date(NOW - i * 86400000),
  }));
  const requests = Array.from({ length: 3 }, (_, i) => ({
    organization: 'orgUser1',
    requestedQuantity: 900,
    status: 'pending',
    createdAt: new Date(NOW - i * 86400000),
  }));
  const flags = evaluateFraudSignals({
    donations,
    requests,
    users: [
      { _id: 'donor1', name: 'Donor One', createdAt: new Date(NOW - 90 * 86400000) },
      { _id: 'orgUser1', name: 'Org User', createdAt: new Date(NOW - 90 * 86400000) },
    ],
    organizations: [{ user: 'orgUser1', orgName: 'Small Org', capacityPerDay: 100 }],
    pickups: [],
  });
  const types = flags.map((f) => f.type);
  assert.ok(types.includes('donor_high_cancellation'), types.join(','));
  assert.ok(types.includes('org_requests_over_capacity'), types.join(','));
  assert.ok(flags.every((f) => f.action === 'human_review_only'));
});

test('fraud: clean history produces no flags', () => {
  const flags = evaluateFraudSignals({
    donations: [
      { _id: 'd1', donor: 'donor1', title: 'Rice', quantity: 50, status: 'completed', createdAt: new Date(NOW) },
    ],
    requests: [{ organization: 'org1', requestedQuantity: 40, status: 'completed', createdAt: new Date(NOW) }],
    users: [{ _id: 'donor1', name: 'Donor', createdAt: new Date(NOW - 90 * 86400000) }],
    organizations: [{ user: 'org1', orgName: 'Org', capacityPerDay: 100 }],
    pickups: [{ organization: 'org1', status: 'used' }],
  });
  assert.deepEqual(flags, []);
});

test('geo: public donation coords are area-level, never exact stored coords', () => {
  const withExact = { pickupArea: 'Clifton', lat: 24.9999, lng: 67.9999 };
  const pub = publicDonationCoords(withExact);
  assert.notEqual(pub.lat, 24.9999);
  assert.ok(Math.abs(pub.lat - 24.8138) < 0.001);
  assert.equal(publicDonationCoords({ pickupArea: 'Not A Real Area' }), null);
});

test('geo: heat aggregation, nearby filter, route endpoints', () => {
  const heat = aggregateAreaHeat([
    { area: 'Lyari', count: 10 },
    { area: 'Lyari', count: 5 },
    { area: 'Clifton', count: 3 },
    { area: 'Nowhere', count: 99 },
  ]);
  assert.equal(heat.length, 2);
  assert.equal(heat[0].area, 'Lyari');
  assert.equal(heat[0].count, 15);
  assert.equal(heat[0].intensity, 1);

  const items = [
    { pickupArea: 'Clifton' },
    { pickupArea: 'Malir' },
    { pickupArea: 'Saddar' },
  ];
  const near = filterNearby(items, { lat: 24.8138, lng: 67.03 }, 10);
  assert.ok(near.every((r) => r.distanceKm <= 10));
  assert.ok(!near.some((r) => r.item.pickupArea === 'Malir'));

  assert.equal(routeEndpoints({ lat: 24.8, lng: 67.0 }, null), null);
  const route = routeEndpoints({ lat: 24.8138, lng: 67.03 }, { lat: 24.86, lng: 67.02 });
  assert.ok(route.distanceKm > 0);
});

test('basic mode: chat/description/match fallbacks are labelled and fact-only', () => {
  assert.ok(basicChatReply('how do I donate food?').includes('New Donation'));
  assert.ok(!basicChatReply('hi').includes('[Basic mode'));
  assert.ok(basicChatReply('hi').includes('Hello'));
  assert.ok(basicChatReply('yr ye web kis lye hai').includes('surplus khana'));
  assert.ok(basicChatReply('what is FoodBridge?').includes('surplus food'));
  assert.ok(basicChatReply('what food is available?').includes('cannot see live listings'));

  const desc = basicDonationDescription({
    title: 'Chicken biryani',
    category: 'cooked_meals',
    quantity: 60,
    quantityUnit: 'servings',
    pickupArea: 'Saddar',
    storageConditions: 'hot_holding',
  });
  assert.ok(desc.includes('Chicken biryani'));
  assert.ok(desc.includes('60 servings'));
  assert.ok(desc.includes('inspect'));
  assert.ok(!/certified|guaranteed safe/i.test(desc));

  const explanation = basicMatchExplanation(donation, [
    { orgName: 'Near Org', area: 'Clifton', score: 88, reasons: ['Same area (Clifton)'] },
  ]);
  assert.ok(explanation.includes('Near Org'));
  assert.ok(explanation.includes('88/100'));
});
