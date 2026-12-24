import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { summaryForUser } from '@/lib/gamificationData';

export const dynamic = 'force-dynamic';

// Certificate data for the signed-in user (or any user for admins).
// verificationCode is a fingerprint of the issued stats, not a credential.
export async function GET(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    const requestedId = new URL(req.url).searchParams.get('userId') || auth.user.id;
    if (!mongoose.isValidObjectId(requestedId)) return fail('User not found.', 404);
    if (requestedId !== auth.user.id && auth.user.role !== 'admin') {
      return fail('You can only view your own certificate.', 403);
    }
    await connectDB();
    const user = await User.findById(requestedId).select('name role createdAt').lean();
    if (!user) return fail('User not found.', 404);
    const org = user.role === 'welfare'
      ? await WelfareOrganization.findOne({ user: user._id }).select('orgName area').lean()
      : null;
    const gamification = await summaryForUser({ id: String(user._id), role: user.role });
    const issuedAt = new Date().toISOString();
    const verificationCode = crypto
      .createHash('sha256')
      .update(`${user._id}:${gamification.completed}:${gamification.points}:${issuedAt.slice(0, 10)}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();
    return ok({
      certificate: {
        recipientName: org?.orgName || user.name,
        accountName: user.name,
        role: user.role,
        area: org?.area || null,
        memberSince: user.createdAt,
        completed: gamification.completed,
        points: gamification.points,
        level: gamification.level,
        badges: gamification.badges.filter((b) => b.earned),
        stats: gamification.stats,
        issuedAt,
        verificationCode,
        issuer: 'FoodBridge — Rescue Food. Reduce Waste. Feed Hope.',
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
