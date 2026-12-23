import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoDataset } from '../../lib/demoDataset.js';
import { mongoDbName, isDemoDbName, resolveMongoUri } from '../../lib/demoMode.js';

test('demo dataset meets ecosystem counts and lifecycle consistency', () => {
  const d = buildDemoDataset(new Date());
  const byRole = (r) => d.users.filter((u) => u.role === r).length;
  assert.equal(byRole('welfare'), 8);
  assert.equal(byRole('donor'), 8);
  assert.equal(byRole('volunteer'), 8);
  assert.equal(d.donations.length, 30);
  assert.ok(d.requests.length >= 20);
  assert.ok(d.pickups.length >= 15);
  assert.ok(d.assignments.filter((a) => a.status === 'delivered').length >= 10);
  for (const don of d.donations) {
    if (don.status === 'expired') {
      assert.ok(!d.pickups.some((p) => p.donationKey === don.key && p.status === 'used'), don.key);
      assert.ok(!d.distributions.some((x) => x.donationKey === don.key), don.key);
    }
    if (don.status === 'completed') {
      assert.ok(d.pickups.some((p) => p.donationKey === don.key && p.status === 'used'), don.key);
      assert.ok(d.distributions.some((x) => x.donationKey === don.key), don.key);
    }
  }
  assert.ok(d.users.every((u) => u.email.endsWith('@demo.foodbridge.pk')));
});

test('demo isolation guards refuse non-demo databases', () => {
  assert.equal(mongoDbName('mongodb+srv://user:pass@cluster.example.net/foodbridge_demo?retryWrites=true'), 'foodbridge_demo');
  assert.equal(isDemoDbName('foodbridge_demo'), true);
  assert.equal(isDemoDbName('foodbridge'), false);
  assert.throws(() => resolveMongoUri({ DEMO_MODE: 'true', MONGODB_URI: 'mongodb://h/foodbridge' }));
  assert.throws(() => resolveMongoUri({ DEMO_MODE: 'true', DEMO_MONGODB_URI: 'mongodb://h/foodbridge' }));
  assert.equal(
    resolveMongoUri({ DEMO_MODE: 'true', DEMO_MONGODB_URI: 'mongodb://h/foodbridge_demo', MONGODB_URI: 'mongodb://h/foodbridge' }),
    'mongodb://h/foodbridge_demo',
  );
});
