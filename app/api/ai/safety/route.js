import { requireUser, ok, readJson, handleError, checkRate, zodFail, aiFail } from '@/lib/api';
import { aiSafetySchema } from '@/lib/validation';
import { safetyGuidance } from '@/services/aiService';

export async function POST(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-safety', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = aiSafetySchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    const result = await safetyGuidance(parsed.data, { actor: auth.user, req });
    return ok(result);
  } catch (error) {
    const aiResponse = aiFail(error);
    if (aiResponse) return aiResponse;
    return handleError(error);
  }
}
