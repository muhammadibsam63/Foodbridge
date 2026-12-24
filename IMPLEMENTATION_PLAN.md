# FOODBRIDGE 2.0 — Implementation Plan

Status key: ✅ done & verified · 🟡 partial · ⬜ not started.

## Phase 1 — Backend hardening ✅
- ✅ Lifecycle `disputed` state + `statusHistory` audit trail on every
  transition; illegal jumps rejected.
- ✅ Pickup security: HMAC hash at rest, AES cipher for donor display,
  attempt lockout, legacy plaintext dual-verify with on-touch migration.
- ✅ Food-safety fields (allergens enum, packaging, preparedAt, handling
  instructions, quality notes, safety acknowledgement) end-to-end:
  model → validation → form → shapes → safety panel.
- ✅ Notifications: categories, per-user preferences (account always
  delivered), dedupe, expiry reminders.
- ✅ CSRF hardening (including unparsable Origin), rate limits.
- ✅ Report model + abuse APIs + admin queue UI; dispute raise/resolve UI.
- ✅ Admin health, AI usage, platform config APIs + minimal UI panels.
- ✅ Analytics filters, CSV export (formula-injection safe), meals
  estimate formula documented in code.
- ✅ Gamification APIs (me, leaderboard, certificate) + panel UI.

## Phase 2 — AI & maps ✅/🟡
- ✅ `aiService` with mode-labelled basic fallback; usage logging
  (`ai.usage` activity) without storing prompts/replies.
- ✅ Insights, demand prediction, matching scorers, fraud signals,
  period report endpoints; admin AI-usage panel.
- ✅ Premium map components with area-level privacy and consent gating;
  exact coordinates never public.
- 🟡 Real-provider AI depends on OpenRouter free-tier availability;
  Gemini blocked by owner age verification (switch-ready code).

## Phase 3 — Frontend redesign ✅
- ✅ Obsidian/Ivory/Champagne-Gold system, Manrope + Inter, landing hero,
  `/transparency`, restyled auth with the four demo cards kept, four
  dashboard identities, gamification/safety/expiry components,
  notification grouping + preferences UI, magnetic/cursor accents,
  modal portal behaviour preserved.
- ✅ PWA icons/splashes regenerated in the 2.0 palette at prebuild;
  manifest theme `#111210`.

## Phase 4 — QA, docs, release ✅
- ✅ Unit 30/30, lint clean, production build pass.
- ✅ Local E2E 35/35 on isolated in-memory MongoDB (demo seed).
- ✅ Screenshots desktop/mobile, overflow 0 (emulation).
- ✅ AUDIT_REPORT, FEATURE_STATUS, CHANGELOG and updated README,
  ARCHITECTURE, API_DOCUMENTATION, DATABASE_SCHEMA, SECURITY,
  DEPLOYMENT, TESTING.
- ✅ Push to `main`; production + demo deployments verified live.

## Next (not in 2.0) ⬜
- ⬜ Configure Resend email and Cloudinary in Vercel; verify delivery.
- ⬜ Enforce maintenance mode; shared cache/rate-limit store (Redis);
  scheduled expiry/reminder cron instead of opportunistic sweeps.
- ⬜ Session revocation list; leaderboard sort by points.
- ⬜ Physical-device QA: PWA install, QR camera scan, GPS, iOS Safari.
- ⬜ Gemini key once age verification clears; paid AI tier for latency.
