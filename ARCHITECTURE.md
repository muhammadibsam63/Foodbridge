# FOODBRIDGE — Architecture

**Product:** FOODBRIDGE — AI-powered food donation and welfare management platform for Karachi
**Live:** https://foodbridge-ten-eta.vercel.app
**Repository:** https://github.com/muhammadibsam63/Foodbridge

This document describes the system as implemented in this repository.

---

## 1. System Overview

FOODBRIDGE is a single Next.js application (App Router) that serves the public website, three role portals (Donor, Welfare Organization, Admin), and a JSON API from the same codebase. All persistent data lives in MongoDB Atlas. AI calls are made server-side to OpenRouter (live) or Google Gemini (ready, pending key). The app is deployed on Vercel.

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["Next.js UI<br/>Public site · Donor · Welfare · Admin"]
    end
    subgraph Vercel["Vercel (Next.js 15 App Router)"]
        MW["middleware.js<br/>route gating + CSRF origin check"]
        PAGES["Server / Client Components<br/>app/(public), app/(auth), app/donor,<br/>app/welfare, app/admin"]
        API["API Route Handlers<br/>app/api/**"]
        LIB["Domain logic<br/>lib/ · services/"]
    end
    DB[("MongoDB Atlas<br/>database: foodbridge<br/>Mongoose models")]
    AI["AI providers (server-side)<br/>OpenRouter (live) · Gemini (ready)"]
    CLD["Cloudinary (optional)<br/>image uploads"]

    UI --> MW --> PAGES
    UI --> MW --> API
    API --> LIB --> DB
    PAGES --> LIB
    LIB --> AI
    API --> CLD
```

Key properties:

- **JavaScript/JSX only** — no TypeScript anywhere in the source.
- **Server-enforced authorization** — middleware gates dashboard routes, and every API route re-verifies the signed session against the database and checks role/ownership.
- **Database is the source of truth** — matching, stats, and charts are computed from MongoDB; AI only explains/summarizes real data.

## 2. Tech Stack

Versions are from `package.json` in this repository.

| Layer | Technology | Version |
| --- | --- | --- |
| Framework | Next.js (App Router) | ^15.5.0 |
| UI runtime | React / React DOM | ^19.1.0 |
| Language | JavaScript (ES modules) + JSX | — |
| Database | MongoDB Atlas + Mongoose | mongoose ^8.14.0 |
| Styling | Tailwind CSS + PostCSS + Autoprefixer | tailwindcss ^3.4.17 |
| Icons | Font Awesome (solid/regular/brands) | @fortawesome/* ^7.3.1, react-fontawesome ^3.5.0 |
| Animation | GSAP + ScrollTrigger (@gsap/react) | gsap ^3.13.0 |
| Charts | Recharts | ^3.0.0 |
| Forms | React Hook Form + Zod (+ @hookform/resolvers) | ^7.56.0 / zod ^3.25.0 |
| Password hashing | bcryptjs | ^3.0.2 |
| AI providers | OpenRouter (live), Google Gemini (ready) | via `lib/gemini.js` |
| Image uploads | Cloudinary SDK (optional) | ^2.6.0 |
| Maps / QR | Leaflet, qrcode | ^1.9.4 / ^1.5.4 |
| Linting | ESLint + eslint-config-next | ^9.26.0 / ^15.5.0 |
| Hosting | Vercel | — |

## 3. Repository Structure

```text
app/
  (public)/            Home, about, how-it-works, available-food (+[id]), impact, contact
  (auth)/              login, register (+donor, +welfare), forgot-password,
                       reset-password, verify-email, account-status, unauthorized
  donor/               overview, donations (list/new/[id]), requests, pickups,
                       history, profile, notifications
  welfare/             overview, browse (+[id]), requests, accepted, pickups,
                       verify, distribution, profile, notifications
  admin/               overview, donors, organizations, verifications, donations,
                       requests, pickups, reports, analytics, ai-insights,
                       notifications, activity, settings
  api/                 JSON API route handlers (see Section 6)
components/
  anim/ auth/ charts/ dashboard/ forms/ layout/ map/ public/ ui/ welfare/
hooks/                 useFetch.js
lib/                   auth, mongodb, lifecycle, permissions, notifications,
                       validation, rateLimit, gemini (AI client), cloudinary,
                       email, geo, csv, constants, serialize, settings, …
models/                Mongoose models (see Section 7)
services/              aiService, matchingService, analyticsService
utils/                 api client, cn, format helpers
scripts/               seed.mjs, smoke-test.mjs, db-check.mjs
middleware.js          dashboard route gating + CSRF origin check for /api
tailwind.config.js     design tokens (emerald palette, Jakarta/Inter)
```

## 4. Routing Map

| Area | Routes |
| --- | --- |
| Public | `/`, `/about`, `/how-it-works`, `/available-food`, `/available-food/[id]`, `/impact`, `/contact` |
| Auth | `/login`, `/register`, `/register/donor`, `/register/welfare`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account-status`, `/unauthorized` |
| Donor | `/donor`, `/donor/donations`, `/donor/donations/new`, `/donor/donations/[id]`, `/donor/requests`, `/donor/pickups`, `/donor/history`, `/donor/profile`, `/donor/notifications` |
| Welfare | `/welfare`, `/welfare/browse`, `/welfare/browse/[id]`, `/welfare/requests`, `/welfare/accepted`, `/welfare/pickups`, `/welfare/verify`, `/welfare/distribution`, `/welfare/profile`, `/welfare/notifications` |
| Volunteer | `/volunteer`, `/volunteer/tasks`, `/volunteer/history`, `/volunteer/profile`, `/volunteer/notifications` |
| Admin | `/admin`, `/admin/donors`, `/admin/organizations`, `/admin/verifications`, `/admin/donations`, `/admin/requests`, `/admin/pickups`, `/admin/volunteers`, `/admin/distributions`, `/admin/reconciliation`, `/admin/reports`, `/admin/analytics`, `/admin/ai-insights`, `/admin/notifications`, `/admin/activity`, `/admin/settings` |

## 5. Authentication and RBAC

- Passwords are hashed with **bcrypt** (cost 12) via `lib/auth.js`.
- On login the server issues a signed session token (HMAC-SHA256 over a payload of user id, role, issued-at, expiry, keyed by `AUTH_SECRET`) in an **HTTP-only cookie** (`fb_session`, 7-day TTL).
- `middleware.js` redirects unauthenticated visitors away from `/donor`, `/welfare`, `/admin`, and blocks cross-site mutating `/api` calls (Origin host must match Host) as CSRF protection.
- Dashboard layouts and **every API route** re-verify the token and load the user from MongoDB; role and resource ownership are checked server-side (`lib/permissions.js`). The role in the token is never trusted on its own for authorization decisions.
- Registration creates Donor, Welfare Organization or Volunteer accounts — **Admin cannot be self-registered**. Welfare organizations require admin verification before requesting; volunteer profiles start `pending` and require admin approval before assignment (suspending a volunteer also suspends their login).
- Email-verification and password-reset tokens are random, stored **hashed** (SHA-256), single-use, and expiring (`PasswordResetToken` model; verification fields on `User`).
- Sensitive endpoints are rate-limited (`lib/rateLimit.js`). Suspended users are blocked at login and on authenticated requests.

```mermaid
sequenceDiagram
    participant B as Browser
    participant M as middleware.js
    participant A as API route
    participant D as MongoDB
    B->>A: POST /api/auth/login (email, password)
    A->>D: load user, bcrypt.compare
    A-->>B: Set-Cookie fb_session (HTTP-only, signed, 7 days)
    B->>M: GET /admin (cookie)
    M->>M: cookie present? else redirect /login?next=
    B->>A: GET /api/admin/summary (cookie)
    A->>D: verify signature, load user, check role = admin
    A-->>B: JSON or 401/403
```

## 6. API Route Inventory

All routes live under `app/api/`. Mutating routes require authentication and role checks unless noted public.

**Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/change-password`

**Public / shared:** `GET /health`, `POST /contact`, `GET /donations` (public list, approximate area only), `GET /donations/[id]`, `GET /dashboard/badges`

**Donations & requests:** `POST /donations`, `PATCH /donations/[id]`, `POST /donations/[id]/cancel`, `GET /donations/[id]/matches`, `GET|POST /donations/[id]/requests`, `GET /requests`, `GET /requests/[id]`, `POST /requests/[id]/[action]` (approve/reject/ready/complete…)

**Pickups:** `GET /pickups`, `POST /pickups/verify` (one-time 6-digit code)

**Donor:** `GET /donor/summary`, `GET /donor/donations`, `GET|PATCH /donor/profile`

**Welfare:** `GET /welfare/summary`, `GET /welfare/recommendations`, `GET|PATCH /welfare/profile`, `GET /welfare/volunteers`, `GET|POST|PATCH /welfare/assignments`, `GET|POST /welfare/distributions`

**Volunteer:** `GET|PATCH /volunteer/profile`, `GET|PATCH /volunteer/tasks`, `GET /volunteer/rewards`

**Reviews:** `GET|POST /reviews` (participants of picked-up/completed donations)

**Notifications:** `GET /notifications`, `POST /notifications/[id]/read`, `POST /notifications/read-all`

**Uploads:** `POST /uploads` (validated image upload; Cloudinary when configured)

**AI:** `GET|POST /ai/chat`, `POST /ai/describe`, `POST /ai/safety`, `GET|POST /ai/insights`

**Admin (admin role only):** `GET /admin/summary`, `GET /admin/users`, `POST /admin/users/[id]/suspend`, `GET /admin/organizations`, `POST /admin/organizations/[id]/review`, `GET /admin/donations`, `POST /admin/donations/[id]/moderate`, `GET|PATCH /admin/volunteers`, `GET /admin/distributions`, `GET /admin/reconciliation` (read-only), `GET /admin/analytics`, `GET /admin/reports` (CSV), `GET /admin/activity`, `GET|PATCH /admin/settings`, `GET|PATCH /admin/profile`

Full inventory with payloads: `API_DOCUMENTATION.md`. Browse surfaces (public API, public available-food, welfare browse) share `lib/search.js` `buildLiveDonationQuery`/`donationSortSpec`.

## 7. Data Models

Mongoose models in `models/`. Relationships are ObjectId references.

| Model | Purpose | Key fields / references |
| --- | --- | --- |
| `User` | Account for all three roles | name, email, passwordHash, role, status (active/suspended), emailVerified + verification token hash/expiry, lastLoginAt |
| `DonorProfile` | Donor details | → User, donorType, phone, address, area, city, lat/lng, bio |
| `WelfareOrganization` | Organization profile + verification | → User, orgName, regNumber, contactPerson, phone, area, capacityPerDay, foodTypes, vehicleType, documents, verificationStatus (pending/approved/rejected), reviewedBy → User |
| `Donation` | A food listing | → User (donor), title, category, description (+AI-generated flag), quantity/unit/quantityRemaining, preparationAt, pickup window, storageConditions, imageUrl, pickupAddress (private), pickupArea (public), GeoJSON location, status, acceptedRequest → DonationRequest, acceptedOrganization → User |
| `DonationRequest` | Organization's request | → Donation, → User (donor), → User (organization), requestedQuantity, collectionNotes, pickup contact, vehicleType, status, donorResponseNote, ready/pickedUp/completed timestamps, distributionNotes/count |
| `PickupVerification` | One-time pickup proof | → Donation, → DonationRequest, donor/organization → User, code, token, status, issuedAt/expiresAt/usedAt, verifiedBy, method |
| `Notification` | In-app notification | → User, type, title, message, link, read/readAt |
| `Conversation` / `Message` | AI assistant chat history | → User; → Conversation, role, content |
| `ActivityLog` | Audit trail | actor → User, actorName/Role, action, entityType/entityId, description, meta, ip, userAgent |
| `PasswordResetToken` | Reset tokens (hashed) | → User, tokenHash, expiresAt, usedAt |
| `ContactMessage` | Public contact form | name, email, subject, message, status |
| `Setting` | Persisted system settings | key, value |

```mermaid
erDiagram
    User ||--o| DonorProfile : has
    User ||--o| WelfareOrganization : has
    User ||--o{ Donation : publishes
    Donation ||--o{ DonationRequest : receives
    User ||--o{ DonationRequest : "requests (org)"
    DonationRequest ||--o| PickupVerification : "verified by"
    User ||--o{ Notification : receives
    User ||--o{ Conversation : chats
    Conversation ||--o{ Message : contains
    User ||--o{ ActivityLog : acts
```

Privacy rule enforced in serialization (`lib/serialize.js`): public donation payloads contain `pickupArea` only; `pickupAddress` is included only for the donor, the accepted organization, and admins.

## 8. Donation State Machine

Implemented in `lib/lifecycle.js`. Every transition is checked server-side against this map; anything else is rejected.

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> available: publish
    draft --> cancelled
    draft --> rejected: admin moderation
    available --> requested: org requests
    available --> cancelled
    available --> expired: pickup window passed
    requested --> available: request rejected/withdrawn
    requested --> accepted: donor approves (atomic quantity reserve)
    requested --> cancelled
    requested --> expired
    accepted --> ready_for_pickup
    accepted --> cancelled
    accepted --> expired: window + grace passed
    ready_for_pickup --> picked_up: 6-digit code verified
    ready_for_pickup --> cancelled
    ready_for_pickup --> expired
    picked_up --> completed
    completed --> [*]
    cancelled --> [*]
    rejected --> [*]
    expired --> [*]
```

Concurrency and integrity:

- Request approval reserves quantity with a conditional/atomic update; a second approval that would over-commit fails with a conflict instead of double-promising food.
- Pickup verification codes are one-time with expiry; a second verification attempt is rejected (duplicate pickup prevention).
- `expireStaleDonations()` expires donations past their pickup window (with a grace period for accepted/ready donations), closes open requests, expires active pickup codes, and notifies donor and organizations. Conditional updates make concurrent runs safe.

## 9. AI Architecture

- `lib/gemini.js` is the server-only AI client. Provider selection: **OpenRouter if `OPENROUTER_API_KEY` is set, else Gemini if `GEMINI_API_KEY` is set**, else AI endpoints return an honest "not configured" error. Keys never reach the browser.
- Current production runs OpenRouter free models (`OPENROUTER_MODEL`, default `openrouter/free`). The Gemini path (default model `gemini-flash-latest`, overridable via `GEMINI_MODEL`) is implemented and activates by setting the key; it is not live today because Google account age verification blocks key creation.
- `services/aiService.js` implements the features on top of the client:
  - **Chat assistant** — grounded in platform facts; conversation history persisted (`Conversation`/`Message`).
  - **Description generator** — drafts from donor inputs; donor reviews before publish.
  - **Safety guidance** — educational only, with deterministic fallback guidance (`lib/foodSafety.js`) when AI is unavailable; never certifies food as safe.
  - **Impact insights** — prompts are built from real aggregates (`services/analyticsService.js`).
- `services/matchingService.js` performs **deterministic** matching/ranking (category fit, Karachi area/distance via `lib/geo.js`, quantity, timing). AI may explain a match; it does not decide availability.

## 10. Notifications

`lib/notifications.js` creates `Notification` documents for request, approval/rejection, pickup, completion, expiry, verification, and account events, each with a deep link. Clients poll the notifications API and dashboard badge endpoint; read state is per-user (`read`, `readAt`). There is no WebSocket push in this version.

## 11. File Uploads

`POST /api/uploads` validates image type/size server-side. When Cloudinary environment variables are configured, uploads go to Cloudinary (`lib/cloudinary.js`); otherwise a local fallback is used for development. Cloudinary has not been live-tested in production yet.

## 12. Environment Variables

Names and purpose only — values live in Vercel environment settings / local `.env.local`, never in the repository.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string (database `foodbridge`) |
| `AUTH_SECRET` | Signs session tokens (long random string) |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the deployment |
| `OPENROUTER_API_KEY` | Live AI provider key (server-side only) |
| `OPENROUTER_MODEL` | OpenRouter model id (default `openrouter/free`) |
| `GEMINI_API_KEY` | Google Gemini key when available (server-side only) |
| `GEMINI_MODEL` | Gemini model id override |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Optional image uploads |
| `RESEND_API_KEY` / `EMAIL_FROM` / `CONTACT_EMAIL` | Email sending configuration (not yet live) |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD`, `DEMO_DONOR_*`, `DEMO_WELFARE_*`, `DEMO_VOLUNTEER_EMAIL` / `DEMO_VOLUNTEER_PASSWORD` | Env-synced demo accounts (volunteer unset = not created) |
| `ALLOW_DEV_LINKS` | Development-only: show verification/reset links instead of emailing |
| `SMOKE_BASE_URL` | Target URL for the smoke-test script |

## 13. Deployment

- **Hosting:** Vercel, Git-linked to `main` of this repository; pushes to `main` auto-deploy to production.
- **Production domain:** https://foodbridge-ten-eta.vercel.app.
- **Database:** MongoDB Atlas, database `foodbridge`, accessed by a least-privilege database user with read/write on that database only.
- **Configuration:** all secrets are Vercel environment variables (Production + Preview); nothing secret is committed.
- **Scripts:** `npm run dev`, `npm run build`, `npm run lint`, `npm run seed`, `npm run db:check`, `npm run test:smoke`.

## 14. Security Measures

- bcrypt password hashing; hashed, single-use, expiring verification/reset tokens.
- Signed HTTP-only session cookies; server-side RBAC and ownership checks on every sensitive API.
- Middleware CSRF protection: cross-site mutating API requests are blocked by Origin/Host comparison.
- Zod input validation; NoSQL-injection-safe query construction (no raw user objects in queries).
- Rate limiting on auth and other sensitive endpoints.
- Exact pickup addresses withheld from public payloads until a request is accepted.
- Audit trail via `ActivityLog`; admin actions require confirmation in UI and return visible success/error feedback.
- Demo accounts were removed from the public UI and suspended in production (2026-12-22); seed/test scripts keep clearly labelled test accounts for development only, gated by `DEMO_ACCOUNTS_ENABLED` outside production.

## 15. Testing and Verification Status

Verified for the current production build:

- `npm run lint` clean; `npm run build` passes for all routes.
- Local seeded end-to-end flow checks: registration, admin self-registration rejected, unverified organization blocked from requesting, donation creation, request → donor approval → pickup-code verification → completion, duplicate verification rejected, admin organization approval, notifications, CSV report, contact form.
- Live checks: public/auth pages return 200; donor/welfare/admin logins succeed with correct roles; unauthenticated admin API returns 401; AI chat answers via OpenRouter.
- Responsive screenshots inspected at desktop (1440 px) and mobile (390/360 px); no horizontal overflow.

Not yet tested: physical phone/iOS Safari, real email delivery, Cloudinary live uploads, Gemini provider (blocked by Google age verification), realtime notifications (not implemented).

## 16. Known Limitations

- Email delivery is not configured; verification/reset links are shown in development style instead of emailed.
- AI runs on OpenRouter free models; Gemini code is ready but has no key yet.
- No "remember me"; fixed 7-day session cookie.
- Notifications poll; no realtime push.
- Welfare document upload is in the organization profile, not registration.
- Donor/welfare settings are the profile surface (no separate settings backend).
- Rate limiting is per-instance (in-memory), suitable for the demo scale.
- Pickup code/token stored plaintext server-side (`select:false`), not hashed.
- Distribution events (partial allowed) track received/distributed/remaining by computation; completion remains the separate request-complete step. Reconciliation is a read-only detector (`lib/lifecycle.js`), never an auto-repair.

## 2.0 additions

- Lifecycle engine (`lib/lifecycle.js`): transition map including
  `disputed`, `statusHistory` appended on every transition, opportunistic
  expiry/reminder sweeps (throttled, per-process; no cron).
- Pickup security (`lib/pickupSecurity.js`): HMAC-SHA256 hash at rest,
  AES-encrypted display copy for the owning donor, attempt lockout,
  legacy plaintext dual-verify with on-touch migration.
- Notifications (`lib/notifications.js`): category mapping, per-user
  preferences (`account` always delivered), dedupe keys.
- Reports/disputes: `Report` model, `/api/reports`, admin abuse queue,
  `/api/donations/:id/dispute` (participant raise, admin resolve).
- Admin ops: `/api/admin/health`, `/api/admin/ai-usage` (activity-log
  aggregates, no prompts stored), `/api/admin/platform-config`
  (whitelisted keys; maintenanceMode stored, not yet enforced).
- AI: `services/aiService.js` mode-labelled (`ai` vs `basic`) results,
  `lib/aiInsights.js`, `lib/demandPrediction.js`, matching scorers;
  endpoints under `/api/ai/*`. Basic mode is deterministic and fact-only.
- Gamification: `lib/gamification.js` + `lib/gamificationData.js`
  aggregates from verified activity; certificate fingerprint code.
- Frontend: Obsidian/Ivory/Champagne-Gold tokens, Manrope/Inter,
  `AdminOpsPanels`, `ReportDisputeActions`, `GamificationPanel`
  (self-loading), `SafetyPanel`/`ExpiryChip`; PWA icons generated at
  prebuild by `scripts/generate-pwa-icons.mjs` (pure Node PNG encoder).
- Caches (public stats, platform config) and rate limits are per-process;
  cold starts pay Mongo connect plus sweep on first request.
