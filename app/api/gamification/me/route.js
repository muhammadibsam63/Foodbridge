import { connectDB } from '@/lib/mongodb';
import { requireUser, ok, handleError } from '@/lib/api';
import { summaryForUser } from '@/lib/gamificationData';

export const dynamic = 'force-dynamic';

// Own badges/points/level from verified activity.
export async function GET() {
  const auth = await requireUser(['donor', 'welfare', 'volunteer']);
  if (auth.response) return auth.response;
  try {
    await connectDB();
    return ok({ gamification: await summaryForUser(auth.user) });
  } catch (error) {
    return handleError(error);
  }
}
