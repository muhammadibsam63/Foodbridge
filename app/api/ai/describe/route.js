import { requireUser, ok, readJson, handleError, checkRate, zodFail, aiFail } from '@/lib/api';
import { aiDescribeSchema } from '@/lib/validation';
import { describeDonation } from '@/services/aiService';
import { SAFETY_DISCLAIMER } from '@/lib/constants';

export async function POST(req) {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-describe', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = aiDescribeSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    const description = await describeDonation(parsed.data);
    return ok({
      description,
      disclaimer: 'AI wrote this draft from the details you entered. Review and edit it before you publish.',
      safetyDisclaimer: SAFETY_DISCLAIMER,
    });
  } catch (error) {
    const aiResponse = aiFail(error);
    if (aiResponse) return aiResponse;
    return handleError(error);
  }
}
