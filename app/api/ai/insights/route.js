import { requireUser, ok, handleError, checkRate, aiFail } from '@/lib/api';
import { isAiConfigured, aiStatus } from '@/lib/gemini';
import { getImpactFacts } from '@/services/analyticsService';
import { impactInsights } from '@/services/aiService';
import { getSettingValue, setSettingValue } from '@/lib/settings';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

const CACHE_KEY = 'ai_insights';

export async function GET() {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    const [facts, cached] = await Promise.all([getImpactFacts(), getSettingValue(CACHE_KEY, null)]);
    return ok({
      facts,
      insights: cached?.insights || null,
      generatedAt: cached?.generatedAt || null,
      aiConfigured: isAiConfigured(),
      ai: aiStatus(),
      mode: cached?.insights?.mode || (isAiConfigured() ? 'ai' : 'basic'),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-insights', { limit: 10, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const facts = await getImpactFacts();
    const insights = await impactInsights(facts, { actor: auth.user, req });
    const generatedAt = new Date().toISOString();
    await setSettingValue(CACHE_KEY, { insights, generatedAt, generatedBy: auth.user.name });
    await logActivity({
      actor: auth.user,
      action: 'ai.insights',
      entityType: 'Setting',
      entityId: CACHE_KEY,
      description: `Generated impact insights from current platform data (${insights.mode} mode)`,
      req,
    });
    return ok({ facts, insights, generatedAt, aiConfigured: isAiConfigured(), ai: aiStatus(), mode: insights.mode });
  } catch (error) {
    const aiResponse = aiFail(error);
    if (aiResponse) return aiResponse;
    return handleError(error);
  }
}
