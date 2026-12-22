import bcrypt from 'bcryptjs';
import User from '../models/User.js';

// Keeps the public demo admin account in sync with DEMO_ADMIN_EMAIL /
// DEMO_ADMIN_PASSWORD from the hosting environment. Runs once per server
// process after the first DB connection; failures are non-fatal so a
// seeding hiccup can never take the site down.
const LEGACY_DEMO_ADMIN_EMAIL = 'admin@foodbridge.local';

let ensurePromise = null;

async function syncDemoAdmin() {
  const email = (process.env.DEMO_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.DEMO_ADMIN_PASSWORD || '';
  if (!email || !password) return;

  const existing = await User.findOne({ email }).select('+passwordHash');
  if (!existing) {
    await User.create({
      name: 'FoodBridge Admin',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
      status: 'active',
      emailVerified: true,
    });
  } else {
    let dirty = false;
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      dirty = true;
    }
    if (existing.status !== 'active') {
      existing.status = 'active';
      existing.suspendedReason = '';
      existing.suspendedAt = null;
      dirty = true;
    }
    if (!existing.emailVerified) {
      existing.emailVerified = true;
      dirty = true;
    }
    const matches = await bcrypt.compare(password, existing.passwordHash);
    if (!matches) {
      existing.passwordHash = await bcrypt.hash(password, 12);
      existing.passwordChangedAt = new Date();
      dirty = true;
    }
    if (dirty) await existing.save();
  }

  // Remove the replaced demo admin so only the configured one can sign in.
  if (email !== LEGACY_DEMO_ADMIN_EMAIL) {
    await User.deleteOne({ email: LEGACY_DEMO_ADMIN_EMAIL, role: 'admin' });
  }
}

export function ensureDemoAdmin() {
  if (!ensurePromise) {
    ensurePromise = syncDemoAdmin().catch((error) => {
      // Allow a retry on the next connection attempt.
      ensurePromise = null;
      console.error('ensureDemoAdmin failed:', error?.message || error);
    });
  }
  return ensurePromise;
}
