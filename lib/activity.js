import ActivityLog from '../models/ActivityLog.js';
import { getClientIp } from './rateLimit.js';

export async function logActivity({ actor, action, entityType = '', entityId = '', description = '', meta = {}, req = null }) {
  try {
    await ActivityLog.create({
      actor: actor?.id || actor?._id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      description: String(description).slice(0, 500),
      meta,
      ip: req ? getClientIp(req) : '',
      userAgent: req?.headers?.get('user-agent')?.slice(0, 300) || '',
    });
  } catch (error) {
    console.error('[activity] Failed to write audit log:', error.message);
  }
}
