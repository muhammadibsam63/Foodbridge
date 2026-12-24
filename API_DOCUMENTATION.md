# FOODBRIDGE — API Documentation

All routes are Next.js route handlers under `app/api/`, JSON in/out.
Auth is the HTTP-only `fb_session` cookie; roles are re-read from MongoDB on
every request (`lib/api.js` `requireUser`). Errors return
`{ error: string }` (plus `fields` on 422 validation errors). Mutating
`/api/*` requests with a mismatched `Origin` are rejected by `middleware.js`
(CSRF). No credentials or demo passwords are documented here.

## Public / shared

| Method & path | Auth | Notes |
| --- | --- | --- |
| `GET /api/health` | Public | Liveness check. |
| `POST /api/contact` | Public | Saves a `ContactMessage`. Rate-limited. |
| `GET /api/donations?q=&category=&area=&minQuantity=&sort=&page=&limit=` | Public | Live requestable donations only (`available`/`requested`, pickup window open, quantity remaining > 0) via `lib/search.js`. Tokenised search; unrecognised category/area/minQuantity → 400. Exact pickup address never returned. |
| `GET /api/donations/[id]` | Public/optional | Detail; private fields only for authorized participants. |
| `GET /api/dashboard/badges` | Any role | Notification/action badge counts. |
| `GET /api/notifications`, `POST /api/notifications/[id]/read`, `POST /api/notifications/read-all` | Any role | Own notifications only. |
| `POST /api/uploads` | Any role | Image upload (validated; Cloudinary when configured, else local `public/uploads/`). |
| `GET /api/reviews?donationId=\|revieweeId=` | Any role | Reviews for a donation, a reviewee's ratings, or own reviews. |
| `POST /api/reviews` | Donor/welfare/volunteer | `{ donationId, rating, comment? }`; participants of a picked-up/completed donation only, one per person per donation. |

## Auth

`POST /api/auth/register` (donor, welfare, or volunteer — admin can never
self-register; volunteer profile starts `pending`), `POST /api/auth/login`,
`POST /api/auth/logout`, `GET /api/auth/me`,
`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`,
`POST /api/auth/verify-email`, `POST /api/auth/resend-verification`,
`POST /api/auth/change-password` (signed-in).

Email delivery uses Resend only when `RESEND_API_KEY` is set; it is currently
**unconfigured**, so verification/reset links are only surfaced in
development-link mode (`ALLOW_DEV_LINKS`), not emailed.

## Donor

| Method & path | Notes |
| --- | --- |
| `POST /api/donations` | Create donation (draft or published); food-safety timing rules enforced. |
| `PATCH /api/donations/[id]` | Edit own donation. |
| `POST /api/donations/[id]/cancel` | Donor or admin. |
| `GET /api/donations/[id]/matches` | Deterministic organization ranking (+ optional AI explanation). |
| `GET /api/donations/[id]/requests` | Donor/admin: requests on the donation. |
| `GET /api/donor/summary`, `GET /api/donor/donations`, `GET\|PATCH /api/donor/profile` | Own data only. |

## Requests & pickups (shared lifecycle)

| Method & path | Auth | Notes |
| --- | --- | --- |
| `POST /api/donations/[id]/requests` | Welfare (approved org) | Request a donation. |
| `GET /api/requests?status=&limit=` | Any role | Own requests, scoped by role. |
| `GET /api/requests/[id]` | Participant/admin | Single request. |
| `POST /api/requests/[id]/respond` | Donor | Approve/reject a pending request; approving rejects other pending requests atomically. |
| `POST /api/requests/[id]/ready` | Donor | Mark ready; issues/regenerates the one-time pickup code + QR token. |
| `POST /api/requests/[id]/cancel` | Welfare | Withdraw a pending request. |
| `POST /api/requests/[id]/complete` | Welfare | Legacy completion step: marks request + donation `completed` (optional notes/count). Distribution events alone do not complete a donation. |
| `GET /api/pickups` | Any role | Own pickups, scoped by role. Codes are never shown to admins. |
| `POST /api/pickups/verify` | Welfare (accepted org) | `{ requestId, code }` or `{ token }`. Single-use atomic claim; expired/reused/wrong-organization rejected. Rate-limited per organization. |

## Welfare

| Method & path | Notes |
| --- | --- |
| `GET /api/welfare/summary`, `GET /api/welfare/recommendations`, `GET\|PATCH /api/welfare/profile` | Own organization only. |
| `GET /api/welfare/volunteers?q=&area=` | Approved, active volunteers available for assignment. `id` is the volunteer user id; phone/email are not exposed here. |
| `GET /api/welfare/assignments?status=` | Own assignments. |
| `POST /api/welfare/assignments` | `{ requestId, volunteerId, notes? }` — assign an approved volunteer to an accepted request owned by this organization. |
| `PATCH /api/welfare/assignments` | `{ assignmentId, action: "cancel", reason? }` — cancel a live assignment so the request can be re-assigned. |
| `GET /api/welfare/distributions` | Own distribution events (latest 100) + totals. |
| `GET /api/welfare/distributions?donationId=` | Events + received/distributed/remaining summary for one owned donation. |
| `POST /api/welfare/distributions` | `{ donationId, quantityDistributed, beneficiaries, location, method?, area?, notes?, evidenceUrl?, distributedAt? }`. Donation must be assigned to this organization and `picked_up`/`completed`; over-distribution → 409. Returns the event + summary incl. `readyToComplete`. |

## Volunteer

| Method & path | Notes |
| --- | --- |
| `GET\|PATCH /api/volunteer/profile` | Own profile. Approval status can never be changed here (admin-only). |
| `GET /api/volunteer/tasks?status=` | Own assignments + rewards. Pickup address/contacts only while a task is live. |
| `PATCH /api/volunteer/tasks` | `{ assignmentId, status, note? }`; transitions validated server-side: `assigned → accepted → on_the_way → arrived → collected → delivered` (cancel only before setting out). Does **not** replace welfare pickup verification/distribution. |
| `GET /api/volunteer/rewards` | Achievements computed from delivered assignments only. |

## Admin (admin role only)

`GET /api/admin/summary`, `GET /api/admin/users`,
`POST /api/admin/users/[id]/suspend`, `GET /api/admin/organizations`,
`POST /api/admin/organizations/[id]/review`, `GET /api/admin/donations`,
`POST /api/admin/donations/[id]/moderate`, `GET /api/admin/analytics`,
`GET /api/admin/reports` (CSV), `GET /api/admin/activity`,
`GET|PATCH /api/admin/settings`, `GET|PATCH /api/admin/profile`, plus:

| Method & path | Notes |
| --- | --- |
| `GET /api/admin/volunteers?status=&q=&page=&limit=` | Volunteer profiles with completed-task counts. |
| `PATCH /api/admin/volunteers` | `{ id, action: "approve"\|"reject"\|"suspend", note? }`; `id` may be profile or user id. Suspend also suspends the login; approve reactivates it. |
| `GET /api/admin/distributions?q=&page=&limit=` | All distribution events with donation title + organization name, received/remaining/`isPartial` per record, `summary` totals (events, distributed incl. per-unit breakdown, beneficiaries, organizations) over the filtered set, and `pagination`. |
| `GET /api/admin/reconciliation?limit=` | Read-only lifecycle inconsistency report: `{ generatedAt, readOnly, healthy, scanned, summary: { total, bySeverity, byCode }, issues: [{ code, severity, entityType, entityId, message, related }], issuesReturned }`. Default limit 200, max 1000; summary always covers the full scan. |

## AI (server-side only)

`GET|POST /api/ai/chat`, `POST /api/ai/describe` (donor),
`POST /api/ai/safety` (signed-in; deterministic rules always run, AI can only
raise risk), `GET|POST /api/ai/insights` (admin).
Provider: OpenRouter when `OPENROUTER_API_KEY` is set (live today, free
models), else Gemini when `GEMINI_API_KEY` is set (currently blocked — no key;
Google age verification). Without any key these return
`503 AI_NOT_CONFIGURED` (safety falls back to deterministic rules).

## 2.0 endpoints

| Method & path | Role | Purpose |
|---|---|---|
| GET/PATCH `/api/notifications/preferences` | any signed-in | Category preferences; `account` always true |
| POST/GET `/api/reports` | any signed-in | Submit abuse/safety report; list own reports |
| GET `/api/admin/abuse-reports?status=&category=` | admin | Abuse queue with counts |
| PATCH `/api/admin/abuse-reports/:id` | admin | reviewing/resolved/dismissed + note |
| POST `/api/donations/:id/dispute` | donor/welfare participant | Raise dispute with reason |
| PATCH `/api/donations/:id/dispute` | admin | Resolve to a lifecycle status |
| GET `/api/admin/health` | admin | DB ping, counts, integration booleans (no secrets) |
| GET `/api/admin/ai-usage?days=` | admin | AI call counts by feature/role/day |
| GET/PATCH `/api/admin/platform-config` | admin | Whitelisted operational config |
| GET `/api/gamification/me` | donor/welfare/volunteer | Points, level, badges from verified activity |
| GET `/api/gamification/leaderboard?limit=` | any signed-in | Names + counts only, no emails |
| GET `/api/gamification/certificate` | donor/welfare/volunteer (admin: any userId) | Certificate data + verification code |
| POST `/api/ai/report` | admin | Period (`weekly`/`monthly`) report from real numbers |
| GET `/api/ai/fraud-signals` | admin | Rule-based flags for human review only |
| GET `/api/ai/demand` | admin | Demand prediction from historical data |
| GET `/api/ai/matching?donationId=` | signed-in | Organization recommendations for a donation |
| GET `/api/ai/usage` | admin | AI usage summary |

AI responses carry a mode label (`ai` or `basic`); basic mode is
deterministic, fact-only and never presented as model output. Donation
create/update accepts `allergens` (enum array), `packaging` (enum),
`preparedAt`, `handlingInstructions`, `qualityNotes` and requires
`safetyAcknowledged: true`.
