import { clearSessionCookie, getCurrentUser } from '@/lib/auth';
import { ok } from '@/lib/api';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const user = await getCurrentUser();
  await clearSessionCookie();
  if (user) {
    await logActivity({ actor: user, action: 'auth.logout', entityType: 'User', entityId: user.id, description: 'Signed out', req });
  }
  return ok({ success: true });
}
