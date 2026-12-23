import { connectDB } from '@/lib/mongodb';
import { requireUser, ok, fail, readJson, handleError, checkRate } from '@/lib/api';
import { isServerDemoMode } from '@/lib/demoMode';
import { getDemoStatus, seedDemoData } from '@/lib/demoSeed';

export const dynamic = 'force-dynamic';

// Demo Controls backend (app/admin/demo/page.jsx).
//
// Guarded on BOTH sides: the requester must be a signed-in admin AND the
// server-only DEMO_MODE flag must be on. NEXT_PUBLIC_DEMO_MODE alone never
// authorizes seeding/resetting, and lib/demoSeed.js additionally refuses
// unless DEMO_MONGODB_URI and the live connection both name a database
// containing "demo" — so this route cannot touch production data.

export async function GET() {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  if (!isServerDemoMode()) {
    return ok({ demoMode: false, database: null, counts: null });
  }
  try {
    await connectDB();
    const status = await getDemoStatus();
    return ok(status);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  if (!isServerDemoMode()) {
    return fail(
      'Demo mode is off on this server, so demo seeding and reset are disabled. Production data cannot be changed here.',
      403
    );
  }

  const limited = checkRate(req, 'admin-demo', { limit: 5, windowMs: 10 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const action = body.action;
    if (!['seed', 'reset'].includes(action)) {
      return fail('Choose a demo action: "seed" or "reset".', 400);
    }

    await connectDB();
    // reset = delete demo-tagged records, then restore the presentation
    // dataset fresh. seed = idempotent upsert/refresh.
    const result = await seedDemoData({ reset: action === 'reset' });
    return ok({
      success: true,
      action,
      demoMode: true,
      database: result.database,
      counts: result.counts,
      seededAt: result.seededAt,
      message:
        action === 'reset'
          ? 'Demo data has been reset to the original presentation dataset.'
          : 'Demo data has been seeded and refreshed.',
    });
  } catch (error) {
    return handleError(error);
  }
}
