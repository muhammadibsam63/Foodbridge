import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret-at-least-16-chars';

const { canTransition, transitionUpdate, statusHistoryEntry } = await import('../../lib/lifecycle.js');
const {
  pickupSecretFields,
  verifyPickupSecret,
  displayPickupSecrets,
  isLegacyPickupRecord,
  legacyMigrationUpdate,
  nextAttemptState,
  isPickupLocked,
  tokenLookupHash,
} = await import('../../lib/pickupSecurity.js');
const { wantsNotification, resolveCategory } = await import('../../lib/notifications.js');
const { mealsEstimate, mealsFromByUnit } = await import('../../services/analyticsService.js');
const { pointsFor, badgesFor, summarize } = await import('../../lib/gamification.js');
const { donationSchema, platformConfigSchema, reportCreateSchema } = await import('../../lib/validation.js');

const BIND = { donationId: 'd1', requestId: 'r1', organizationId: 'o1', volunteerId: 'v1' };

test('lifecycle transitions incl. disputed', () => {
  assert.equal(canTransition(null, 'available'), true);
  assert.equal(canTransition(null, 'completed'), false);
  assert.equal(canTransition('ready_for_pickup', 'disputed'), true);
  assert.equal(canTransition('completed', 'disputed'), true);
  assert.equal(canTransition('disputed', 'completed'), true);
  assert.equal(canTransition('disputed', 'draft'), false);
  assert.equal(canTransition('cancelled', 'disputed'), false);
  assert.equal(canTransition('picked_up', 'available'), false);
});

test('transitionUpdate appends history and rejects illegal jumps', () => {
  const update = transitionUpdate('available', 'requested', { id: 'u1', role: 'welfare' }, {}, 'First request');
  assert.equal(update.$set.status, 'requested');
  assert.equal(update.$push.statusHistory.from, 'available');
  assert.equal(update.$push.statusHistory.actor, 'u1');
  assert.ok(update.$push.statusHistory.at instanceof Date);
  assert.equal(transitionUpdate('available', 'completed', null), null);
  const same = transitionUpdate('available', 'available', null, { title: 'x' });
  assert.equal(same.$push, undefined);
  assert.equal(statusHistoryEntry(null, 'draft', null).actorRole, 'system');
});

test('pickup secrets: hashed at rest, bound verify, donor display decrypts', () => {
  const fields = pickupSecretFields({ code: '123456', token: 'tok-abc', ...BIND });
  assert.equal(fields.code, '');
  assert.ok(fields.token.startsWith('hash:'));
  assert.ok(!JSON.stringify(fields).includes('123456'));
  assert.ok(!JSON.stringify(fields).includes('tok-abc'));
  const record = { donation: 'd1', request: 'r1', organization: 'o1', volunteer: 'v1', ...fields };
  assert.equal(verifyPickupSecret('code', '123456', record), true);
  assert.equal(verifyPickupSecret('code', '000000', record), false);
  assert.equal(verifyPickupSecret('token', 'tok-abc', record), true);
  // Binding: same code against another org/volunteer must fail.
  assert.equal(verifyPickupSecret('code', '123456', { ...record, organization: 'o2' }), false);
  assert.equal(verifyPickupSecret('code', '123456', { ...record, volunteer: 'v2' }), false);
  assert.equal(verifyPickupSecret('code', '123456', { ...record, donation: 'd2' }), false);
  // Placeholder token is not usable.
  assert.equal(verifyPickupSecret('token', fields.token, { ...record, tokenHash: '' }), false);
  assert.deepEqual(displayPickupSecrets(record), { code: '123456', token: 'tok-abc' });
  assert.equal(tokenLookupHash('tok-abc'), fields.tokenLookupHash);
});

test('legacy plaintext dual-verify and migration preserves code', () => {
  const legacy = { donation: 'd1', request: 'r1', organization: 'o1', volunteer: null, code: '654321', token: 'legacy-tok' };
  assert.equal(isLegacyPickupRecord(legacy), true);
  assert.equal(verifyPickupSecret('code', '654321', legacy), true);
  assert.equal(verifyPickupSecret('token', 'legacy-tok', legacy), true);
  const migration = legacyMigrationUpdate(legacy);
  assert.equal(migration.$set.code, '');
  assert.ok(migration.$set.token.startsWith('hash:'));
  const migrated = { ...legacy, ...migration.$set };
  assert.equal(isLegacyPickupRecord(migrated), false);
  assert.equal(verifyPickupSecret('code', '654321', migrated), true);
  assert.deepEqual(displayPickupSecrets(migrated), { code: '654321', token: 'legacy-tok' });
});

test('pickup lockout after max attempts', () => {
  let record = { attempts: 0, lockedUntil: null };
  for (let i = 0; i < 4; i += 1) {
    const state = nextAttemptState(record, { maxAttempts: 5 });
    assert.equal(state.locked, false);
    record = { attempts: state.attempts, lockedUntil: state.lockedUntil };
  }
  const fifth = nextAttemptState(record, { maxAttempts: 5 });
  assert.equal(fifth.locked, true);
  assert.equal(fifth.remaining, 0);
  assert.equal(isPickupLocked({ lockedUntil: fifth.lockedUntil }), true);
  assert.equal(isPickupLocked({ lockedUntil: new Date(Date.now() - 1000) }), false);
});

test('notification categories and opt-outs (account always delivered)', () => {
  assert.equal(resolveCategory({ type: 'expiry_reminder' }), 'reminders');
  assert.equal(resolveCategory({ type: 'request_new' }), 'requests');
  assert.equal(wantsNotification({ reminders: false }, 'reminders'), false);
  assert.equal(wantsNotification({ reminders: false }, 'requests'), true);
  assert.equal(wantsNotification({ account: false }, 'account'), true);
  assert.equal(wantsNotification(undefined, 'system'), true);
  assert.equal(wantsNotification({}, 'donations'), true);
});

test('meals estimate formula', () => {
  assert.equal(mealsEstimate(10, 'servings'), 10);
  assert.equal(mealsEstimate(10, 'kg'), 25);
  assert.equal(mealsEstimate(4, 'litres'), 10);
  assert.equal(mealsEstimate(99, 'boxes'), 0);
  assert.equal(mealsFromByUnit([{ unit: 'servings', total: 5 }, { unit: 'kg', total: 2 }]), 10);
});

test('gamification points and badges from completed counts', () => {
  assert.equal(pointsFor('donor', { completed: 2, mealsEstimate: 95 }), 109);
  assert.equal(pointsFor('welfare', { completed: 1, beneficiaries: 40 }), 54);
  assert.equal(pointsFor('volunteer', { completed: 3 }), 30);
  assert.equal(badgesFor(5).filter((b) => b.earned).length, 2);
  const summary = summarize('donor', { completed: 0 });
  assert.equal(summary.level, 'Newcomer');
  assert.equal(summary.nextBadge.remaining, 1);
});

test('food-safety fields validate and mass assignment is stripped', () => {
  const base = {
    title: 'Biryani trays',
    category: 'cooked_meals',
    description: 'Fresh chicken biryani, sealed trays.',
    quantity: 20,
    quantityUnit: 'servings',
    preparationAt: new Date().toISOString(),
    pickupWindowStart: new Date(Date.now() + 3600000).toISOString(),
    pickupWindowEnd: new Date(Date.now() + 7200000).toISOString(),
    storageConditions: 'hot_holding',
    pickupAddress: 'Street 1, Clifton, Karachi',
    pickupArea: 'Clifton',
    safetyAcknowledged: true,
    allergens: ['eggs', 'milk'],
    packaging: 'foil_trays',
    handlingInstructions: 'Keep hot',
    qualityNotes: 'Cooked today',
    status: 'completed',
    donor: 'attacker-controlled',
  };
  const parsed = donationSchema.safeParse(base);
  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues));
  assert.deepEqual(parsed.data.allergens, ['eggs', 'milk']);
  assert.equal('status' in parsed.data, false);
  assert.equal('donor' in parsed.data, false);
  assert.equal(donationSchema.safeParse({ ...base, allergens: ['plutonium'] }).success, false);
  assert.equal(donationSchema.safeParse({ ...base, packaging: 'nuclear' }).success, false);
  // Optional: legacy payload without safety fields still validates.
  const { allergens, packaging, handlingInstructions, qualityNotes, ...legacy } = base;
  assert.equal(donationSchema.safeParse(legacy).success, true);
});

test('platform config and report schemas whitelist fields', () => {
  const config = platformConfigSchema.parse({ pickupCodeMaxAttempts: 5, isAdmin: true, maintenanceMode: true });
  assert.deepEqual(config, { pickupCodeMaxAttempts: 5, maintenanceMode: true });
  assert.equal(platformConfigSchema.safeParse({ pickupCodeMaxAttempts: 1 }).success, false);
  assert.equal(
    reportCreateSchema.safeParse({ targetType: 'donation', category: 'unsafe_food', description: 'Food smelled spoiled at pickup.' }).success,
    true
  );
  assert.equal(
    reportCreateSchema.safeParse({ targetType: 'donation', category: 'nope', description: 'Food smelled spoiled at pickup.' }).success,
    false
  );
});
