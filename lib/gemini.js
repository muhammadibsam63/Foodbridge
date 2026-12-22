// Server-side Google Gemini client. The API key never leaves the server.

const DEFAULT_MODEL = 'gemini-flash-latest';

export class AiNotConfiguredError extends Error {
  constructor(message = 'AI is not configured on this server. Add GEMINI_API_KEY to enable AI features.') {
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

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function aiModel() {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

export async function generateText({ system, prompt, temperature = 0.4, maxTokens = 800, json = false }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiNotConfiguredError();

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(aiModel())}:generateContent`;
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
  return text;
}

export async function generateJson({ system, prompt, temperature = 0.3, maxTokens = 900 }) {
  const raw = await generateText({ system, prompt, temperature, maxTokens, json: true });
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        /* fall through */
      }
    }
    throw new AiError('The AI service returned a response we could not read. Please try again.', 502);
  }
}
