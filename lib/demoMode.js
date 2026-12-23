// Demo-mode flag — single source of truth for demo gating.
//
// Two env vars, always set together for a demo deployment:
//   DEMO_MODE=true              server-only switch (backend isolation / seed)
//   NEXT_PUBLIC_DEMO_MODE=true  public switch (banner, demo login cards, links)
//
// isDemoMode() is true when either is set, so UI code can use it on both
// sides. Server actions that seed/reset data must ALSO require the
// server-only DEMO_MODE flag (see isServerDemoMode) — never trust the
// public flag alone for a destructive operation.

const flagOn = (value) => String(value || '').trim().toLowerCase() === 'true';

export function isDemoMode() {
  return flagOn(process.env.DEMO_MODE) || flagOn(process.env.NEXT_PUBLIC_DEMO_MODE);
}

/** Strict server-side check for seed/reset and DB isolation. */
export function isServerDemoMode() {
  return flagOn(process.env.DEMO_MODE);
}

/** Public/UI check — safe in client components (inlined at build time). */
export function isPublicDemoMode() {
  return flagOn(process.env.NEXT_PUBLIC_DEMO_MODE);
}

// ---------------------------------------------------------------------------
// Database isolation (server only — never import these into client code;
// they read DEMO_MONGODB_URI which must stay server-side).
//
// When the server-only DEMO_MODE=true, the app connects ONLY to
// DEMO_MONGODB_URI and that URI's database name must contain "demo"
// (e.g. "foodbridge_demo"). A missing demo URI or a non-demo database name
// is a hard error — never a silent fallback to MONGODB_URI — so a demo
// deployment or demo seed cannot read/write production data by accident.
// NEXT_PUBLIC_DEMO_MODE alone never switches the database.
// Error messages never include the connection string (it may contain
// credentials), at most the database name.
// ---------------------------------------------------------------------------

/** Extracts the database name from a MongoDB connection string. */
export function mongoDbName(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const trimmed = uri.trim();
  try {
    const parsed = new URL(trimmed);
    return decodeURIComponent(parsed.pathname.replace(/^\//, '').split('/')[0] || '');
  } catch {
    // Replica-set URIs (mongodb://host1,host2/db) fail WHATWG URL parsing.
    const afterScheme = trimmed.replace(/^mongodb(\+srv)?:\/\//i, '');
    const slash = afterScheme.indexOf('/');
    if (slash === -1) return '';
    const dbPart = afterScheme.slice(slash + 1).split(/[/?]/)[0];
    try {
      return decodeURIComponent(dbPart);
    } catch {
      return dbPart;
    }
  }
}

export function isDemoDbName(dbName) {
  return typeof dbName === 'string' && dbName.toLowerCase().includes('demo');
}

/** Throws unless `uri` points at a database whose name contains "demo". */
export function assertDemoDatabase(uri, envVarName = 'DEMO_MONGODB_URI') {
  if (!uri) {
    throw new Error(
      `DEMO_MODE=true but ${envVarName} is not set. Demo mode requires a separate demo database; refusing to fall back to MONGODB_URI.`
    );
  }
  const dbName = mongoDbName(uri);
  if (!isDemoDbName(dbName)) {
    throw new Error(
      `Refusing demo database: ${envVarName} database name "${dbName || '(none)'}" does not contain "demo". ` +
        'Point it at a dedicated demo database (e.g. foodbridge_demo) so demo data can never touch production.'
    );
  }
  return dbName;
}

/**
 * The single place that decides which connection string the app uses.
 * DEMO_MODE=true -> DEMO_MONGODB_URI (required, demo db name enforced).
 * Otherwise      -> MONGODB_URI (unchanged production behaviour).
 */
export function resolveMongoUri(env = process.env) {
  if (flagOn(env?.DEMO_MODE)) {
    assertDemoDatabase(env.DEMO_MONGODB_URI);
    return env.DEMO_MONGODB_URI;
  }
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set. Add your MongoDB connection string to .env.local.');
  }
  return env.MONGODB_URI;
}
