# FOODBRIDGE — Feature Status

Honest status at 2.0 (2026-12-24). WORKING = implemented and tested ·
PARTIAL = works with stated limits · BROKEN = present but failing ·
MISSING = not implemented / not configured.

| Feature | Status | Notes |
|---|---|---|
| Donation lifecycle (draft→available→requested→accepted→ready→picked up→completed, cancelled/rejected/expired/disputed) | WORKING | statusHistory audit; E2E verified |
| Requests, accept/reject, partial distribution | WORKING | E2E verified |
| Pickup code + QR (hash+cipher, lockout, legacy migrate) | WORKING | wrong/right/reuse E2E verified |
| Food-safety declaration + panel | WORKING | canonical fields end-to-end |
| Volunteer role, assignments, rewards | WORKING | demo-seeded; physical device untested |
| Reviews | WORKING | API + UI from 1.x |
| Notifications + categories + preferences | WORKING | GET/PATCH round-trip verified |
| Expiry reminders | PARTIAL | opportunistic sweep, no cron |
| Abuse reports + admin queue | WORKING | submit→resolve E2E verified |
| Disputes | WORKING | raise→admin resolve E2E verified |
| Admin health / AI usage / platform config | WORKING | panels in Reports/Settings/AI Insights |
| Maintenance mode enforcement | MISSING | stored in config only |
| Analytics filters + CSV export | WORKING | formula-injection safe |
| Gamification points/badges/leaderboard/certificate | WORKING | leaderboard sorts by completed, points may look unordered |
| AI chat/describe/safety/insights (OpenRouter) | PARTIAL | free-tier latency/availability; labelled basic fallback |
| AI demand/matching/fraud/report endpoints | WORKING | basic/rules mode verified locally |
| Gemini provider | MISSING | owner age-verification block; code switch-ready |
| Maps (area privacy, consent, heat, route) | WORKING | exact address/coords never public |
| Transparency page | WORKING | live DB numbers only |
| Demo ecosystem (isolated DB, banner, reset) | WORKING | separate deployment |
| Public demo cards on production login | WORKING | intentional owner decision |
| PWA install + APK download | PARTIAL | icons regenerated 2.0; physical install untested |
| Email delivery (verify/reset) | MISSING | Resend not configured |
| Cloudinary uploads | MISSING | local-disk fallback (not persistent on Vercel) |
| Session revocation on logout | MISSING | stateless 7-day token |
| Shared cache / distributed rate limiting | MISSING | per-process only |
| Scheduled jobs (expiry, reminders, digest) | MISSING | opportunistic sweeps only |
| Physical-device QA (camera QR, GPS, iOS) | MISSING | emulation only |
