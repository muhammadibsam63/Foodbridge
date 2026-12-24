import { requireUser, ok, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { platformConfigSchema } from '@/lib/validation';
import { getPlatformConfig, savePlatformConfig } from '@/lib/settings';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

// Admin platform config (Setting key 'platform_config'), whitelisted fields.
export async function GET() {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  try {
    return ok({ config: await getPlatformConfig() });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-platform-config', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;
  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = platformConfigSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const config = await savePlatformConfig(parsed.data, auth.user.id);
    await logActivity({
      actor: auth.user, action: 'settings.platform_config', entityType: 'Setting', entityId: 'platform_config',
      description: `Updated platform config (${Object.keys(parsed.data).join(', ') || 'no changes'})`,
      meta: { changedKeys: Object.keys(parsed.data) }, req,
    });
    return ok({ config, message: 'Platform config saved.' });
  } catch (error) {
    return handleError(error);
  }
}
