import { getCurrentUser } from '@/lib/auth';
import { ok } from '@/lib/api';
import { ROLE_HOME } from '@/lib/constants';

export async function GET() {
  const user = await getCurrentUser();
  return ok({ user, home: user ? ROLE_HOME[user.role] : null });
}
