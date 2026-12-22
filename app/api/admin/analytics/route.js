import { requireUser, ok, fail, handleError } from '@/lib/api';
import { getAdminAnalytics } from '@/services/analyticsService';

export const dynamic = 'force-dynamic';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';

    if (from && !DATE_RE.test(from)) return fail('Invalid "from" date. Use YYYY-MM-DD.', 422);
    if (to && !DATE_RE.test(to)) return fail('Invalid "to" date. Use YYYY-MM-DD.', 422);
    if (from && to && from > to) return fail('The start date must be before or equal to the end date.', 422);

    const analytics = await getAdminAnalytics({ from: from || undefined, to: to || undefined });
    return ok(analytics);
  } catch (error) {
    return handleError(error);
  }
}
