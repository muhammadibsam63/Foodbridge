# FOODBRIDGE 2.0 — Audit Report

**Date:** 2026-12-24 · **Production:** https://foodbridge-ten-eta.vercel.app ·
**Demo:** https://foodbridge-demo-six.vercel.app ·
**Repository:** https://github.com/muhammadibsam63/Foodbridge

## Scope

Full audit and integration of the three FoodBridge 2.0 workstreams
(backend hardening, AI/maps, White + green emerald redesign (obsidian/gold rejected by owner 2026-12-25, reverted same day)) on top
of the live 1.x platform: donation lifecycle, pickup verification, food
safety, notifications, abuse reporting, admin operations, analytics,
gamification, AI labelling, maps/privacy, PWA, demo ecosystem, security
posture and documentation. No fake statistics, fake AI or fake live data
were introduced; every number shown is computed from the database.

## Verified working (evidence)

- Unit tests: `npm run test:unit` — 30/30 pass (lifecycle incl. disputed,
  pickup hash/cipher/lockout/legacy dual-verify, notification categories,
  meals formula, gamification, safety validation, CSV injection, demo
  isolation, AI basic-mode labelling, matching/fraud/report rules).
- Lint: `npm run lint` — clean. Production build: `npm run build` — pass
  (prebuild regenerates PWA icons/splashes in the 2.0 palette).
- Local end-to-end (isolated in-memory MongoDB, demo-mode seed, production
  build): 35/35 checks — four role logins; create donation with safety
  fields; public shape hides exact address; request → accept → ready →
  wrong code rejected → correct code verifies → reuse blocked →
  distribution complete; report submit → admin abuse queue resolve;
  dispute raise → admin resolve; admin health/ai-usage/platform-config/
  abuse-reports; notification preferences GET/PATCH round-trip (account
  always delivered); gamification me/leaderboard/certificate; AI chat in
  labelled basic mode (no key locally) and demand/matching/fraud-signals/
  report/usage endpoints.
- Screenshots: desktop 1440px and mobile 390px for home, login,
  transparency and all four dashboards; horizontal overflow 0px on every
  captured page (emulation, not a physical device).

## Bugs found and fixed in integration

1. Donation form sent free-text allergens, `packagingType` values and an
   `expiryAt` field the API schema does not accept — safety data would
   have been rejected/stripped. Form now maps allergens to the canonical
   enum, sends canonical `packaging`, `preparedAt`, `handlingInstructions`
   and `qualityNotes`.
2. `lib/shapes.js` public shape omitted `safetyAcknowledged`; safety panel
   ignored prepared/storage/handling/quality fields. Both fixed; public
   and welfare detail pages now render the canonical shape directly.
3. Notification preferences UI used localStorage plus a defensive POST to
   a PATCH-only endpoint with wrong category keys. It now loads
   `GET /api/notifications/preferences`, saves via PATCH with rollback and
   toast feedback, uses the real categories, and locks `account` on.
4. Admin APIs for abuse reports, health, AI usage and platform config had
   no UI. Minimal panels added to Admin → Reports (abuse queue with
   review/resolve/dismiss), Admin → Settings (platform config + health)
   and Admin → AI Insights (AI usage).
5. Report/dispute APIs had no UI. `ReportDisputeActions` added to public,
   donor and welfare donation detail pages (dispute participant-only,
   enforced server-side).
6. Gamification panel rendered nothing when dashboard summaries carried
   no gamification data and had no certificate entry point. It now loads
   `/api/gamification/me` + leaderboard and offers "My certificate"
   (hidden for admin, whose role the certificate endpoint excludes).
7. PWA icon generator still produced the old green palette; regenerated
   in obsidian/graphite/ivory/champagne-gold. Manifest theme/background
   `#111210` already matches obsidian.
8. Earlier workstream fixes retained: request-rollback data loss, CSRF
   unparsable-Origin handling, `distributedCount` being dropped, unknown
   analytics sort returning 400.

## Known limitations / blockers (honest)

- **Email unconfigured** in production (no Resend key): verification and
  password-reset emails are not delivered; development links are shown
  only outside production. Configure `RESEND_API_KEY` + `EMAIL_FROM`.
- **Cloudinary unconfigured**: uploads fall back to local disk, which does
  not persist on Vercel. Configure the three `CLOUDINARY_*` variables.
- **Gemini blocked** by Google age verification for the owner account; AI
  runs on OpenRouter free models, with a labelled basic (rule-based,
  fact-only) fallback when no provider answers. Basic mode is never
  presented as AI.
- **Maintenance mode** is stored in platform config but not yet enforced
  across the site.
- **Per-process caches** (public stats 60s, platform config, rate limits,
  expiry sweep throttle) are per serverless instance, not shared; values
  can differ briefly between instances. No Redis/queue/cron: expiry and
  reminder sweeps run opportunistically on requests.
- **Cold starts**: first request after idle pays Mongo connect + sweep;
  homepage timing was fixed in the 2026-12-24 speed commit (duplicate
  sweep removed, stats cached) and re-verified after this deploy.
- Session tokens are stateless (7-day); logout does not revoke other
  sessions. Pickup codes are HMAC-hashed at rest with an encrypted copy
  for donor display; legacy plaintext records dual-verify and migrate.
- Leaderboard ordering is by completed count; displayed points can appear
  out of order. Physical-device PWA install, camera QR scan, GPS and iOS
  behaviour are untested.
- The four public demo cards on production login are intentional (owner
  decision); the demo deployment is a separate database with DEMO MODE
  banner and reset controls.

## Security notes

CSRF Origin checks on mutations, zod whitelists (mass-assignment safe),
role re-read from DB per request, pickup lockout after max attempts,
rate limiting on auth/verify/report/preferences, CSV formula-injection
neutralisation, public shapes never expose exact pickup address or
coordinates, admin health exposes configuration booleans only. No secrets
are committed; all credentials live in Vercel environment variables.
