import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { notificationCategoryForType } from './constants.js';

// Categories that are always delivered (security/account integrity).
const ALWAYS_DELIVER = new Set(['account']);

export function resolveCategory(payload = {}) {
  return payload.category || notificationCategoryForType(payload.type || 'system');
}

// Pure preference check (unit-testable). Missing preferences = opted in.
export function wantsNotification(preferences, category) {
  if (ALWAYS_DELIVER.has(category)) return true;
  if (!preferences || typeof preferences !== 'object') return true;
  return preferences[category] !== false;
}

function buildDoc(userId, payload, retryCount = 0) {
  const { dedupeKey, category, ...rest } = payload || {};
  return {
    user: userId,
    ...rest,
    category: category || resolveCategory(payload),
    dedupeKey: dedupeKey ? String(dedupeKey).slice(0, 160) : null,
    deliveryStatus: 'delivered',
    retryCount,
    lastRetryAt: retryCount ? new Date() : null,
  };
}

async function createWithRetry(doc) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await Notification.create({ ...doc, retryCount: attempt, lastRetryAt: attempt ? new Date() : null });
    } catch (error) {
      if (error?.code === 11000) return null; // dedupeKey already delivered
      lastError = error;
    }
  }
  throw lastError;
}

export async function notify(userId, payload) {
  if (!userId) return null;
  try {
    const category = resolveCategory(payload);
    if (!ALWAYS_DELIVER.has(category)) {
      const user = await User.findById(userId).select('notificationPreferences').lean();
      if (user && !wantsNotification(user.notificationPreferences, category)) return null;
    }
    if (payload?.dedupeKey) {
      const existing = await Notification.findOne({ user: userId, dedupeKey: String(payload.dedupeKey) })
        .select('_id')
        .lean();
      if (existing) return null;
    }
    return await createWithRetry(buildDoc(userId, payload));
  } catch (error) {
    console.error('[notify] Failed to create notification:', error.message);
    return null;
  }
}

export async function notifyMany(userIds, payload) {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (!ids.length) return;
  try {
    const category = resolveCategory(payload);
    let recipients = ids;
    if (!ALWAYS_DELIVER.has(category)) {
      const users = await User.find({ _id: { $in: ids } }).select('notificationPreferences').lean();
      const optedOut = new Set(
        users.filter((u) => !wantsNotification(u.notificationPreferences, category)).map((u) => String(u._id))
      );
      recipients = ids.filter((id) => !optedOut.has(id));
    }
    if (!recipients.length) return;
    if (payload?.dedupeKey) {
      // Per-user dedupe: insert individually so one duplicate cannot fail all.
      await Promise.all(recipients.map((id) => notify(id, payload)));
      return;
    }
    await Notification.insertMany(recipients.map((id) => buildDoc(id, payload)), { ordered: false });
  } catch (error) {
    console.error('[notify] Failed to create notifications:', error.message);
  }
}

export async function notifyAdmins(payload) {
  try {
    const admins = await User.find({ role: 'admin', status: 'active' }).select('_id').lean();
    await notifyMany(admins.map((a) => a._id), payload);
  } catch (error) {
    console.error('[notify] Failed to notify admins:', error.message);
  }
}
