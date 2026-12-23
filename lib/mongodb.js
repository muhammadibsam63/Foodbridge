import mongoose from 'mongoose';
import { ensureDemoAdmin } from './demoAdmin.js';
import { isServerDemoMode, resolveMongoUri } from './demoMode.js';

export { isDemoMode, isServerDemoMode } from './demoMode.js';

const globalCache = globalThis;
if (!globalCache.__foodbridgeMongoose) {
  globalCache.__foodbridgeMongoose = { conn: null, promise: null, uri: null };
}
const cached = globalCache.__foodbridgeMongoose;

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
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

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
  }
  return cached.conn;
}

export function dbState() {
  return mongoose.connection.readyState;
}
