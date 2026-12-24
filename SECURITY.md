# FOODBRIDGE — Security

## Authentication & sessions

- Passwords hashed with bcrypt (cost 12) via `lib/auth.js`; hashes are
  `select:false` and never returned.
- Session cookie `fb_session`: HTTP-only, SameSite=Lax, HMAC-SHA256 signed
  with `AUTH_SECRET`, 7-day TTL. Sessions become invalid when the password
  changes, the account is suspended, or the user no longer exists.
- Email-verification and password-reset tokens are random, stored hashed
  (SHA-256), single-use and expiring.
- Generic login errors (no account enumeration); no stack traces to clients.

## Authorization

- Four roles (`donor`, `welfare`, `volunteer`, `admin`); admin can never
  self-register, and registration ignores any role sent by the browser
  beyond choosing donor/welfare/volunteer account type.
- Every protected API re-verifies the session and loads the user from
  MongoDB; role + resource ownership are checked server-side
  (`lib/api.js`, `lib/permissions.js`). Portal layouts and `middleware.js`
  gate `/donor`, `/welfare`, `/volunteer`, `/admin`.
- Welfare organizations must be admin-approved before requesting.
  Volunteers must be admin-approved before assignment; suspending a
  volunteer also suspends their login.
- Privacy: exact pickup addresses/contacts are withheld from public
  payloads and revealed only to authorized participants after acceptance
  (volunteers only during a live assignment). Pickup codes/tokens are never
  shown to admins or the public.

## Request protections

- CSRF: `middleware.js` rejects mutating `/api/*` requests whose `Origin`
  host does not match the app host.
- Zod validation on inputs (unknown keys stripped), Mongoose schema
  validation, regex-escaped search, no user-controlled objects injected
  into queries.
- Rate limiting on login, registration, password reset, contact, uploads,
  requests, pickup verification, distribution recording, volunteer/admin
  actions and AI calls (`lib/rateLimit.js`).
- Uploads: size limit, JPEG/PNG/WebP checked by magic bytes, randomised
  file names; Cloudinary when configured, else local `public/uploads/`.
- Security headers in `next.config.mjs`. Audit trail via `ActivityLog`
  (including volunteer actors) for registrations, logins, lifecycle steps,
  admin decisions, exports and settings changes.
- Secrets live only in environment variables (Vercel / `.env.local`), never
  in the repository or documentation. Demo accounts are env-synced from
  `DEMO_*` variables with no credential fallbacks in source.

## Honest limits (known, not hidden)

- **In-memory rate limiting**: fixed-window buckets in one Node process.
  Multi-instance deployments need a shared store (e.g. Redis), otherwise
  limits are per-instance and reset on restart.
- **Plaintext pickup code/token server-side**: `PickupVerification.code`
  and `.token` are stored unhashed (`select:false`, loaded only for donor
  display/verification). Database read access would expose live codes
  until expiry/use. Hashing them is future work.
- **Email unconfigured**: Resend is wired (`lib/email.js`) but no
  `RESEND_API_KEY` is set in production, so verification/reset emails are
  not delivered; development links only appear when `ALLOW_DEV_LINKS` is on.
- **AI providers**: OpenRouter (free models) is live; Gemini code is ready
  but blocked (no key — Google age verification). AI output never certifies
  food safety and can only raise the deterministic risk level.
- Lazy expiry (no scheduler/cron): stale donations/codes close when
  lifecycle code runs during requests.
- Reconciliation (`GET /api/admin/reconciliation`) is read-only reporting;
  it does not auto-repair inconsistent records.

## 2.0 hardening

- Pickup codes/tokens: HMAC-hashed at rest, encrypted display copy only
  for the owning donor, lockout after `pickupCodeMaxAttempts`, one-time
  use with replay blocking, legacy plaintext dual-verify + migration.
- CSRF: Origin checked on mutations, including unparsable Origin values
  (rejected, not crashed). Zod whitelists on every write (mass-assignment
  safe); roles re-read from MongoDB per request.
- Rate limits: login, pickup verify, reports, disputes, notification
  preferences, platform config (per-process counters).
- Public shapes never include exact pickup address or coordinates;
  maps show area-level positions; leaderboard exposes names/counts only.
- Admin health/AI-usage expose counts and configuration booleans only —
  never secret values, prompts or replies. CSV exports neutralise
  spreadsheet formula injection.
- Known gaps: stateless 7-day sessions are not revoked on logout;
  maintenance mode is not enforced; email/Cloudinary unconfigured;
  caches and rate limits are per serverless instance.
