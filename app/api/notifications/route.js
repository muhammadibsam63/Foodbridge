import { connectDB } from '@/lib/mongodb';
import Notification from '@/models/Notification';
import { requireUser, ok, fail, handleError, parsePagination } from '@/lib/api';
import { NOTIFICATION_CATEGORIES } from '@/lib/constants';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 15, maxLimit: 50 });
    const unreadOnly = searchParams.get('unread') === '1';

    const query = { user: auth.user.id };
    if (unreadOnly) query.read = false;
    const category = searchParams.get('category') || '';
    if (category && !NOTIFICATION_CATEGORIES.includes(category)) return fail('Unknown notification category.', 422);
    if (category) query.category = category;

    const [docs, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ user: auth.user.id, read: false }),
    ]);

    return ok({
      notifications: serialize(docs),
      unreadCount,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
