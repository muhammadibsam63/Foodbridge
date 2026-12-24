// Server-side AI client. Supports OpenRouter (OPENROUTER_API_KEY) and Google
// Gemini (GEMINI_API_KEY). OpenRouter is used when its key is set, because
// that is the provider configured for FoodBridge today; the Gemini path stays
// ready to switch by setting GEMINI_API_KEY and clearing OPENROUTER_API_KEY.
// API keys never leave the server and are never returned to clients —
// aiStatus() exposes only the provider/model names for honest UI labelling.

const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';
// Headroom for free OpenRouter models that spend tokens on hidden reasoning before they answer.
const OPENROUTER_REASONING_HEADROOM = 900;

export class AiNotConfiguredError extends Error {
  constructor(
    message = 'AI is not configured on this server. Add OPENROUTER_API_KEY (or GEMINI_API_KEY) to enable AI features.'
  ) {
    super(message);
    this.name = 'AiNotConfiguredError';
    this.status = 503;
  }
}

export class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'AiError';
    this.status = status;
  }
}

function aiProvider() {
  if (process.env.OPENROUTER_API_KEY) return 'openrouter';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  return null;
}

export function isAiConfigured() {
  return Boolean(aiProvider());
}

export function aiProviderName() {
  return aiProvider();
}

// Ordered OpenRouter model chain. OPENROUTER_MODELS (comma-separated) wins,
// then legacy OPENROUTER_MODEL. 'openrouter/free' is always appended as the
// last resort: a stale pinned free-model ID in env (404/unavailable) must
// never take AI down when the free router can still serve the request.
export function openRouterModels() {
  const fromEnv = (process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const chain = [...fromEnv];
  if (!chain.includes(DEFAULT_OPENROUTER_MODEL)) chain.push(DEFAULT_OPENROUTER_MODEL);
  return chain;
}

export function aiModel() {
  if (aiProvider() === 'openrouter') return openRouterModels()[0];
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}

// Safe to expose to clients/admin UI: names only, never keys.
export function aiStatus() {
  const provider = aiProvider();
  return { configured: Boolean(provider), provider, model: provider ? aiModel() : null };
}

// Returns { text, provider, model, latencyMs }. `model` is the model the
// provider actually served when it reports one (OpenRouter free routing),
// otherwise the configured model. Throws AiNotConfiguredError / AiError.
export async function generateTextWithMeta({ system, prompt, temperature = 0.4, maxTokens = 800, json = false }) {
  const provider = aiProvider();
  if (!provider) throw new AiNotConfiguredError();
  const startedAt = Date.now();
  const result =
    provider === 'openrouter'
      ? await openRouterText({ system, prompt, temperature, maxTokens })
      : await geminiText({ system, prompt, temperature, maxTokens, json });
  return { ...result, provider, latencyMs: Date.now() - startedAt };
}

export async function generateText(options) {
  const { text } = await generateTextWithMeta(options);
  return text;
}

async function openRouterText({ system, prompt, temperature, maxTokens }) {
  const models = openRouterModels();
  let lastError = null;
  for (const model of models) {
    try {
      return await openRouterModelText({ model, system, prompt, temperature, maxTokens });
    } catch (error) {
      lastError = error;
      // Auth/credit problems will not heal by switching models.
      if (error?.status === 502 && /rejected|no credit/.test(error.message || '')) throw error;
      console.error('[openrouter] Model failed, trying next:', model, error?.status || '', error?.message || '');
    }
  }
  throw lastError || new AiError('The AI service returned an error. Please try again.', 502);
}

async function openRouterModelText({ model, system, prompt, temperature, maxTokens }) {
  const key = process.env.OPENROUTER_API_KEY;
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: prompt });

  let res;
  try {
    res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'X-Title': 'FoodBridge',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens + OPENROUTER_REASONING_HEADROOM,
      }),
      signal: AbortSignal.timeout(45000),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AiError('The AI service took too long to respond. Please try again.', 504);
    }
    throw new AiError('Could not reach the AI service. Check the server connection and try again.', 502);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('[openrouter] Request failed:', res.status, detail.slice(0, 400));
    if (res.status === 429) throw new AiError('The AI service is busy right now. Please try again in a minute.', 429);
    if (res.status === 401 || res.status === 403) {
      throw new AiError('The AI service rejected the request. Check that OPENROUTER_API_KEY is valid.', 502);
    }
    if (res.status === 402) {
      throw new AiError('The AI service account has no credit for this request. Check OPENROUTER_MODEL or add credits.', 502);
    }
    throw new AiError('The AI service returned an error. Please try again.', 502);
  }

  const data = await res.json().catch(() => null);
  const text = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!text) {
    console.error('[openrouter] Empty response from', data?.model || model, 'usage:', JSON.stringify(data?.usage || {}));
    throw new AiError('The AI service returned an empty response. Please try again.', 502);
  }
  return { text, model: data?.model || model };
}

async function geminiText({ system, prompt, temperature, maxTokens, json }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiNotConfiguredError();

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AiError('The AI service took too long to respond. Please try again.', 504);
    }
    throw new AiError('Could not reach the AI service. Check the server connection and try again.', 502);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('[gemini] Request failed:', res.status, detail.slice(0, 400));
    if (res.status === 429) throw new AiError('The AI service is busy right now. Please try again in a minute.', 429);
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new AiError('The AI service rejected the request. Check that GEMINI_API_KEY is valid.', 502);
    }
    throw new AiError('The AI service returned an error. Please try again.', 502);
  }

  const data = await res.json().catch(() => null);
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();
  if (!text) throw new AiError('The AI service returned an empty response. Please try again.', 502);
  return { text, model };
}

export async function generateJsonWithMeta({ system, prompt, temperature = 0.3, maxTokens = 900 }) {
  const meta = await generateTextWithMeta({ system, prompt, temperature, maxTokens, json: true });
  const cleaned = meta.text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return { ...meta, data: JSON.parse(cleaned) };
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return { ...meta, data: JSON.parse(cleaned.slice(start, end + 1)) };
      } catch {
        /* fall through */
      }
    }
    throw new AiError('The AI service returned a response we could not read. Please try again.', 502);
  }
}

export async function generateJson(options) {
  const { data } = await generateJsonWithMeta(options);
  return data;
}
