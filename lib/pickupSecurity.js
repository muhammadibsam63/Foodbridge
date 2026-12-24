// Pickup-code security: hashed-at-rest verification + encrypted donor display.
//
// A 6-digit code must stay visible to the donor until handover, so it cannot
// be stored as a one-way hash alone. Two independent representations are kept:
//   * codeHash / tokenHash — HMAC-SHA256 bound to donation+request+org+
//     volunteer. Verification compares hashes in constant time; a database
//     leak does not reveal usable codes, and a code issued for one
//     donation/organization/volunteer cannot verify another.
//   * codeCipher / tokenCipher — AES-256-GCM under a key derived from
//     AUTH_SECRET, used ONLY to re-display the code/QR to the owning donor.
// Legacy rows with plaintext `code`/`token` (pre-2.0 production + demo seed)
// still verify (dual verify) and are migrated to hash+cipher on first touch
// via legacyMigrationFields(), after which plaintext is unset.
import crypto from 'node:crypto';

function secret(explicit) {
  const value = explicit || process.env.AUTH_SECRET;
  if (!value || value.length < 16) {
    throw new Error('AUTH_SECRET must be set to a long random string to secure pickup codes.');
  }
  return value;
}

function binding({ donationId, requestId, organizationId, volunteerId }) {
  return [donationId, requestId, organizationId, volunteerId || ''].map((v) => String(v || '')).join(':');
}

export function hashPickupSecret(kind, value, bind, explicitSecret) {
  return crypto
    .createHmac('sha256', secret(explicitSecret))
    .update(`pickup-${kind}:${binding(bind)}:${String(value)}`)
    .digest('hex');
}

export function tokenLookupHash(token, explicitSecret) {
  return crypto.createHmac('sha256', secret(explicitSecret)).update(`pickup-token-lookup:${String(token)}`).digest('hex');
}

export function timingSafeEqualHex(a, b) {
  if (!a || !b) return false;
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function cipherKey(explicitSecret) {
  return crypto.createHash('sha256').update(`${secret(explicitSecret)}:pickup-cipher:v1`).digest();
}

export function encryptPickupSecret(value, explicitSecret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', cipherKey(explicitSecret), iv);
  const data = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64url'), tag.toString('base64url'), data.toString('base64url')].join('.');
}

export function decryptPickupSecret(payload, explicitSecret) {
  if (!payload || typeof payload !== 'string') return null;
  const [version, iv, tag, data] = payload.split('.');
  if (version !== 'v1' || !iv || !tag || !data) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', cipherKey(explicitSecret), Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

// Fields to store when issuing/regenerating a code. Never includes plaintext.
export function pickupSecretFields({ code, token, donationId, requestId, organizationId, volunteerId = null }) {
  const bind = { donationId, requestId, organizationId, volunteerId };
  const tokenHash = hashPickupSecret('token', token, bind);
  return {
    code: '',
    // Unique placeholder satisfying the legacy unique index on `token` in
    // production; it is NOT a usable token (legacy verify rejects it).
    token: `hash:${tokenHash}`,
    codeHash: hashPickupSecret('code', code, bind),
    codeCipher: encryptPickupSecret(code),
    tokenHash,
    tokenCipher: encryptPickupSecret(token),
    tokenLookupHash: tokenLookupHash(token),
    volunteer: volunteerId || null,
    attempts: 0,
    lockedUntil: null,
    lastAttemptAt: null,
  };
}

// Verify a presented code/token against a stored record (hash or legacy
// plaintext). bind must be built from the record's own ids so a code cannot
// be replayed against a different donation/org/volunteer binding.
export function verifyPickupSecret(kind, presented, record) {
  if (!presented || !record) return false;
  const bind = {
    donationId: record.donation,
    requestId: record.request,
    organizationId: record.organization,
    volunteerId: record.volunteer || null,
  };
  const storedHash = kind === 'code' ? record.codeHash : record.tokenHash;
  if (storedHash) {
    return timingSafeEqualHex(hashPickupSecret(kind, presented, bind), storedHash);
  }
  const legacy = kind === 'code' ? record.code : record.token;
  if (!legacy || String(legacy).startsWith('hash:')) return false;
  const a = Buffer.from(String(presented));
  const b = Buffer.from(String(legacy));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isLegacyPickupRecord(record) {
  return Boolean(record && record.code && record.token && !String(record.token).startsWith('hash:') && !(record.codeHash && record.tokenHash));
}

// $set/$unset that migrates a legacy plaintext record in place, preserving
// the exact code/token the donor already holds. Returns null when there is
// nothing to migrate or plaintext is incomplete.
export function legacyMigrationUpdate(record) {
  if (!isLegacyPickupRecord(record) || !record.code || !record.token) return null;
  const fields = pickupSecretFields({
    code: record.code,
    token: record.token,
    donationId: record.donation,
    requestId: record.request,
    organizationId: record.organization,
    volunteerId: record.volunteer || null,
  });
  // Migration must not reset an in-progress lockout.
  delete fields.attempts;
  delete fields.lockedUntil;
  delete fields.lastAttemptAt;
  return { $set: fields }; // fields.code='' and token=placeholder clear plaintext
}

// Donor-facing display values: decrypt cipher, fall back to legacy plaintext.
export function displayPickupSecrets(record) {
  return {
    code: decryptPickupSecret(record?.codeCipher) || record?.code || undefined,
    token:
      decryptPickupSecret(record?.tokenCipher) ||
      (record?.token && !String(record.token).startsWith('hash:') ? record.token : undefined),
  };
}

export const PICKUP_MAX_ATTEMPTS_DEFAULT = 5;
export const PICKUP_LOCKOUT_MS = 15 * 60 * 1000;

// Pure lockout decision so it is unit-testable without a database.
export function nextAttemptState(record, { maxAttempts = PICKUP_MAX_ATTEMPTS_DEFAULT, now = new Date() } = {}) {
  const attempts = (record?.attempts || 0) + 1;
  const locked = attempts >= maxAttempts;
  return {
    attempts,
    locked,
    lockedUntil: locked ? new Date(now.getTime() + PICKUP_LOCKOUT_MS) : record?.lockedUntil || null,
    remaining: Math.max(0, maxAttempts - attempts),
  };
}

export function isPickupLocked(record, now = new Date()) {
  return Boolean(record?.lockedUntil && new Date(record.lockedUntil) > now);
}
