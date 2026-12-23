import { connectDB } from '@/lib/mongodb';
import ActivityLog from '@/models/ActivityLog';
import ContactMessage from '@/models/ContactMessage';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const q = (searchParams.get('q') || '').trim().slice(0, 80);
    const action = (searchParams.get('action') || '').trim().slice(0, 60);
    const entityType = (searchParams.get('entityType') || '').trim().slice(0, 60);
    const entityId = (searchParams.get('entityId') || '').trim().slice(0, 60);
    const actorRole = (searchParams.get('actorRole') || '').trim().slice(0, 30);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const query = {};
    if (action) query.action = { $regex: `^${escapeRegex(action)}` };
    if (entityType) query.entityType = entityType;
    if (entityId) query.entityId = entityId;
    if (actorRole) query.actorRole = actorRole;
    if (from || to) {
      query.createdAt = {};
      if (from && !Number.isNaN(Date.parse(from))) query.createdAt.$gte = new Date(from);
      if (to && !Number.isNaN(Date.parse(to))) query.createdAt.$lte = new Date(to);
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      query.$or = [{ actorName: rx }, { description: rx }, { action: rx }, { entityType: rx }, { entityId: rx }];
    }

    const [logs, total, contactMessages] = await Promise.all([
      ActivityLog.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ActivityLog.countDocuments(query),
      page === 1 ? ContactMessage.find().sort({ createdAt: -1 }).limit(10).lean() : [],
    ]);

    return ok({
      logs: serialize(logs),
      contactMessages: serialize(contactMessages),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
