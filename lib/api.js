import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getCurrentUser } from './auth.js';
import { rateLimit, rateLimitResponse, getClientIp } from './rateLimit.js';

export function ok(data, init) {
  return NextResponse.json(data, init);
}

export function fail(message, status = 400, extra = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

// Returns { user } on success or { response } with a ready 401/403 when access is denied.
export async function requireUser(roles = [], forbiddenMessage) {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: fail('You must be signed in to do this.', 401) };
  if (roles.length && !roles.includes(user.role)) {
    return { user: null, response: fail(forbiddenMessage || 'You do not have permission to do this.', 403) };
  }
  return { user };
}

export async function readJson(req) {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { error: fail('Invalid request body.', 400) };
    }
    return { body };
  } catch {
    return { error: fail('Invalid JSON body.', 400) };
  }
}

export function zodFail(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fail('Please fix the highlighted fields.', 422, { fields });
}

export function handleError(error) {
  if (error instanceof ZodError) return zodFail(error);
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    if (field === 'email') return fail('An account with this email already exists.', 409);
    return fail('This record already exists.', 409);
  }
  if (error?.name === 'CastError') return fail('The requested record was not found.', 404);
  console.error('[api] Unhandled error:', error);
  return fail('Something went wrong on our side. Please try again.', 500);
}

export function checkRate(req, name, { limit = 10, windowMs = 60_000, key = '' } = {}) {
  const result = rateLimit(`${name}:${getClientIp(req)}:${key}`, { limit, windowMs });
  if (!result.ok) return rateLimitResponse(result);
  return null;
}

// Maps AI errors to honest API responses. Returns null for non-AI errors.
export function aiFail(error) {
  if (error?.name === 'AiNotConfiguredError') return fail(error.message, 503, { code: 'AI_NOT_CONFIGURED' });
  if (error?.name === 'AiError') return fail(error.message, error.status || 502, { code: 'AI_ERROR' });
  return null;
}

export function parsePagination(searchParams, { defaultLimit = 9, maxLimit = 50 } = {}) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(searchParams.get('limit') || String(defaultLimit), 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
