import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { requireUser, ok, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { notificationPreferencesSchema } from '@/lib/validation';
import { NOTIFICATION_CATEGORIES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

function shape(preferences = {}) {
  return Object.fromEntries(NOTIFICATION_CATEGORIES.map((c) => [c, preferences[c] !== false]));
}

export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    await connectDB();
    const user = await User.findById(auth.user.id).select('notificationPreferences').lean();
    return ok({ preferences: shape(user?.notificationPreferences), alwaysDelivered: ['account'] });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'notification-preferences', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;
  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = notificationPreferencesSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    await connectDB();
    const current = await User.findById(auth.user.id).select('notificationPreferences').lean();
    const preferences = { ...shape(current?.notificationPreferences), ...parsed.data, account: true };
    await User.updateOne({ _id: auth.user.id }, { $set: { notificationPreferences: preferences } });
    return ok({ preferences, message: 'Notification preferences saved.' });
  } catch (error) {
    return handleError(error);
  }
}
