import Notification from '../models/Notification.js';
import User from '../models/User.js';

export async function notify(userId, payload) {
  if (!userId) return;
  try {
    await Notification.create({ user: userId, ...payload });
  } catch (error) {
    console.error('[notify] Failed to create notification:', error.message);
  }
}

export async function notifyMany(userIds, payload) {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (!ids.length) return;
  try {
    await Notification.insertMany(ids.map((user) => ({ user, ...payload })));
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
