import { requireUser, ok, fail, handleError } from '@/lib/api';
import { CATEGORY_VALUES, AREA_NAMES } from '@/lib/constants';
import { toCsv } from '@/lib/csv';
import { logActivity } from '@/lib/activity';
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
    const category = searchParams.get('category') || '';
    const area = searchParams.get('area') || '';
    const format = searchParams.get('format') || 'json';
    if (category && !CATEGORY_VALUES.includes(category)) return fail('Unknown category filter.', 422);
    if (area && !AREA_NAMES.includes(area)) return fail('Unknown area filter.', 422);
    if (!['json', 'csv'].includes(format)) return fail('Unknown format. Use json or csv.', 422);

    if (from && !DATE_RE.test(from)) return fail('Invalid "from" date. Use YYYY-MM-DD.', 422);
    if (to && !DATE_RE.test(to)) return fail('Invalid "to" date. Use YYYY-MM-DD.', 422);
    if (from && to && from > to) return fail('The start date must be before or equal to the end date.', 422);

    const analytics = await getAdminAnalytics({
      from: from || undefined,
      to: to || undefined,
      category: category || undefined,
      area: area || undefined,
    });
    if (format === 'csv') {
      const rows = [
        ...analytics.areas.map((a) => ({ section: 'area', name: a.area, donations: a.donations, completed: a.completed, quantity: a.quantity, mealsEstimate: a.mealsEstimate })),
        ...analytics.categories.map((c) => ({ section: 'category', name: c.label, donations: c.count, completed: c.completed, quantity: c.quantity, mealsEstimate: c.mealsEstimate })),
        ...analytics.monthly.map((m) => ({ section: 'month', name: m.month, donations: m.donations, completed: m.completed, quantity: m.quantity, mealsEstimate: '' })),
      ];
      const csv = toCsv(rows, [
        { header: 'Section', value: (r) => r.section },
        { header: 'Name', value: (r) => r.name },
        { header: 'Donations', value: (r) => r.donations },
        { header: 'Completed', value: (r) => r.completed },
        { header: 'Quantity', value: (r) => r.quantity },
        { header: 'Meals Estimate', value: (r) => r.mealsEstimate },
      ]);
      await logActivity({
        actor: auth.user, action: 'report.export', entityType: 'Report', entityId: 'analytics',
        description: 'Exported analytics CSV', meta: { from: from || null, to: to || null, category, area }, req,
      });
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="foodbridge-analytics-${new Date().toISOString().slice(0, 10)}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }
    return ok(analytics);
  } catch (error) {
    return handleError(error);
  }
}
