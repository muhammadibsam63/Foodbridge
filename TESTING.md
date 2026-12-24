# FOODBRIDGE — Testing

## Commands

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint (Next.js config) over the repo. |
| `npm run build` | Production build (also regenerates PWA icons via `prebuild`). |
| `npm run db:check` | Ping MongoDB and print collection counts. |
| `npm run seed` | **Development only**: clears FoodBridge collections and loads labelled sample data. Never run against production. |
| `npm run test:smoke` | HTTP smoke test (`scripts/smoke-test.mjs`) against a running server (`SMOKE_BASE_URL`). It changes data — re-seed afterwards. |
| `node scripts/audit-reconciliation.mjs` | Read-only lifecycle inconsistency audit (same detector as `GET /api/admin/reconciliation`). |

There is no unit-test framework (no Jest/Vitest) in this project; coverage
is lint + production build + HTTP smoke/audit scripts + live checks.

## What the smoke test covers

Public pages, address privacy, auth, RBAC, CSRF, validation, registration
(including that a browser-supplied admin role is ignored), the full
donation → request → approval → ready → pickup-code verification →
distribution flow, duplicate/reused-code prevention, QR verification,
admin organization approval/suspension/moderation, CSV exports, analytics,
settings, activity log, notifications, dashboard pages per role, and honest
`503 AI_NOT_CONFIGURED` behaviour when no AI key is set.

## Manual / live verification checklist

- Role logins land on the correct portal (`/donor`, `/welfare`,
  `/volunteer`, `/admin`); unauthenticated admin API returns 401.
- Browse/search: tokenised queries (extra spaces, `&`/`and`, word order),
  category/area filters, minimum quantity against remaining quantity,
  exhausted listings hidden, stable pagination.
- Pickup: correct code succeeds once; wrong, reused, expired and
  wrong-organization codes are rejected with clear messages; concurrent
  verification cannot double-claim.
- Volunteer: pending profile invisible to welfare assignment list; admin
  approve/reject/suspend (incl. reactivate) works; task transitions reject
  out-of-order jumps; contacts hidden after delivery/cancellation.
- Distribution: partial events accumulate, remaining quantity is truthful,
  over-distribution is rejected, beneficiaries ≥ 1 enforced, completion is
  a separate step.
- Admin: distributions list/search/pagination and summary totals;
  reconciliation severity counts, search/filter and CSV download match the
  API response.
- PWA: manifest/service worker load; note installed-app caches can show a
  stale icon/UI until reinstall/hard refresh.

## Honest limits

- Not live-tested: real email delivery (provider unconfigured), Gemini
  provider (blocked, no key), Cloudinary uploads, physical-phone/iOS
  behaviour, realtime notifications (polling only).
- AI answers run on OpenRouter free models and can hit free-tier rate
  limits (429); AI quality depends on the configured model/quota.
- Smoke tests mutate the database they run against — use a disposable
  database and re-seed.

## 2.0 test evidence (2026-12-24)

- `npm run test:unit` — 30/30 pass.
- `npm run lint` — clean. `npm run build` — pass (includes icon prebuild).
- Local E2E on isolated in-memory MongoDB with demo-mode seed against the
  production build — 35/35: four role logins; donation create with safety
  fields; public shape privacy; request→accept→ready→wrong code→correct
  code→reuse blocked→distribution; report→admin resolve; dispute→admin
  resolve; admin health/ai-usage/platform-config/abuse-reports;
  notification preferences round-trip; gamification/certificate/
  leaderboard; AI chat basic mode + demand/matching/fraud/report/usage.
- Screenshots desktop 1440px + mobile 390px (home, login, transparency,
  four dashboards) in `~/workspace/foodbridge-screenshots/2.0-*.png`;
  horizontal overflow 0px in emulation. Physical-device, camera-QR, GPS
  and iOS checks remain untested.
