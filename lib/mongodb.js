import mongoose from 'mongoose';
import { ensureDemoAdmin } from './demoAdmin.js';
import { isServerDemoMode, resolveMongoUri } from './demoMode.js';

export { isDemoMode, isServerDemoMode } from './demoMode.js';

const globalCache = globalThis;
if (!globalCache.__foodbridgeMongoose) {
  globalCache.__foodbridgeMongoose = { conn: null, promise: null, uri: null };
}
const cached = globalCache.__foodbridgeMongoose;

// Demo bootstrap guard: a fresh demo deployment starts against an empty
// demo database with no login at all (seed otherwise needs the script or
// an admin, and ensureDemoAdmin is skipped in demo mode). On first connect
// in server demo mode, if the demo DB has zero users, seed once per process.
// seedDemoData's own triple guards re-verify demo mode + demo DB name +
// connected DB name before writing, so this can never seed production.
if (!globalCache.__foodbridgeDemoBootstrap) {
  globalCache.__foodbridgeDemoBootstrap = { promise: null, done: false };
}
const demoBootstrap = globalCache.__foodbridgeDemoBootstrap;

async function ensureDemoSeeded() {
  if (demoBootstrap.done) return;
  if (!demoBootstrap.promise) {
    demoBootstrap.promise = (async () => {
      const users = mongoose.connection.collection('users');
      const existing = await users.findOne({}, { projection: { _id: 1 } });
      if (existing) {
        demoBootstrap.done = true;
        return;
      }
      // Dynamic import avoids a circular import (demoSeed imports models,
      // which do not import this module, but keep the graph one-way anyway).
      const { seedDemoData } = await import('./demoSeed.js');
      const result = await seedDemoData({ reset: false });
      demoBootstrap.done = true;
      console.log(
        `[demo] Auto-seeded empty demo database "${result.database}" (${result.counts?.users ?? '?'} users, ${result.counts?.donations ?? '?'} donations).`
      );
    })().catch((error) => {
      // Never crash a request because bootstrap seeding failed; allow a
      // later request in this process to retry.
      demoBootstrap.promise = null;
      console.error('[demo] Auto-seed of empty demo database failed:', error?.message || error);
    });
  }
  await demoBootstrap.promise;
}

export async function connectDB() {
  // Demo isolation: with DEMO_MODE=true this resolves DEMO_MONGODB_URI and
  // hard-fails unless its database name contains "demo" (see lib/demoMode.js).
  // Without DEMO_MODE it is exactly the previous MONGODB_URI behaviour.
  // Resolved per call (not at module load) so the guard always sees the
  // current environment.
  const uri = resolveMongoUri();

  if (cached.uri && cached.uri !== uri) {
    // Never silently switch databases inside one process: a demo/production
    // mix-up here is exactly what isolation exists to prevent.
    throw new Error(
      'Refusing to switch MongoDB database within the same process. Restart the server after changing DEMO_MODE / database environment variables.'
    );
  }
  if (cached.conn && mongoose.connection.readyState === 1) {
    if (isServerDemoMode()) await ensureDemoSeeded();
    return cached.conn;
  }

  if (!cached.promise) {
    cached.uri = uri;
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        cached.promise = null;
        cached.uri = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  // The env-synced production demo accounts (lib/demoAdmin.js) must never be
  // created in the isolated demo database — the demo seed creates its own
  // @demo.foodbridge.pk accounts there.
  if (!isServerDemoMode()) {
    await ensureDemoAdmin();
  } else {
    await ensureDemoSeeded();
  }
  return cached.conn;
}

export function dbState() {
  return mongoose.connection.readyState;
}
