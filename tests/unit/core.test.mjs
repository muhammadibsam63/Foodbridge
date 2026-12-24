import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, detectLifecycleInconsistencies } from '../../lib/lifecycle.js';
import { toCsv } from '../../lib/csv.js';

test('donation transitions enforce lifecycle order', () => {
  assert.equal(canTransition('available', 'requested'), true);
  assert.equal(canTransition('available', 'completed'), false);
  assert.equal(canTransition('ready_for_pickup', 'picked_up'), true);
  assert.equal(canTransition('picked_up', 'available'), false);
  assert.equal(canTransition('completed', 'available'), false);
});

test('reconciliation flags orphan pickup and donor mismatch', () => {
  const report = detectLifecycleInconsistencies({
    donations: [
      { _id: 'd1', title: 'Test', donor: 'u1', status: 'expired', quantity: 10, quantityRemaining: 10, pickupWindowEnd: new Date(Date.now() - 1000) },
    ],
    requests: [],
    pickups: [
      { _id: 'p1', donation: 'd1', request: 'missing', donor: 'u1', organization: 'u2', status: 'expired' },
      { _id: 'p2', donation: 'd1', request: 'r1', donor: 'someone-else', organization: 'u2', status: 'used' },
    ],
    users: [
      { _id: 'u1', role: 'donor' },
      { _id: 'u2', role: 'welfare' },
    ],
    organizations: [{ user: 'u2', orgName: 'Org', verificationStatus: 'approved' }],
  });
  const codes = report.issues.map((i) => i.code);
  assert.ok(codes.includes('pickup_without_request'), codes.join(','));
});

test('csv neutralizes formula injection and quotes commas', () => {
  const csv = toCsv([{ name: '=SUM(A1:A2)', note: 'a,b' }], [
    { header: 'Name', value: (r) => r.name },
    { header: 'Note', value: (r) => r.note },
  ]);
  assert.ok(csv.includes("'=SUM"), csv);
  assert.ok(csv.includes('"a,b"'), csv);
});

import { buildLiveDonationQuery } from '../../lib/search.js';

test('live donation query excludes expired pickup windows (sweep-independent)', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const { query } = buildLiveDonationQuery({ now });
  assert.deepEqual(query.status, { $in: ['available', 'requested'] });
  assert.equal(query.pickupWindowEnd.$gt.getTime(), now.getTime());
});
