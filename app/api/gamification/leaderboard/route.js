import { connectDB } from '@/lib/mongodb';
import { requireUser, ok, handleError } from '@/lib/api';
import { leaderboard } from '@/lib/gamificationData';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    await connectDB();
    const limit = Math.min(25, Math.max(1, parseInt(new URL(req.url).searchParams.get('limit') || '10', 10) || 10));
    return ok(await leaderboard(limit));
  } catch (error) {
    return handleError(error);
  }
}
