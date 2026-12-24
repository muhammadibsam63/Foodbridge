# FOODBRIDGE

**Rescue Food. Reduce Waste. Feed Hope.**

FOODBRIDGE is a full-stack, database-connected food donation and welfare management platform for Karachi. Donors list surplus food. Verified welfare organizations request it. Donors approve requests, hand over food with a one-time pickup code or QR token, and organizations record how the food was distributed (partial distributions supported). Approved volunteers can be assigned collection/delivery tasks. Admins verify organizations and volunteers, moderate listings, review distributions and reconciliation issues, and monitor the platform.

It is built with **Next.js App Router (JavaScript and JSX only — no TypeScript)**, **MongoDB with Mongoose**, **Tailwind CSS**, **OpenRouter or Google Gemini** (server-side only), **GSAP**, **Font Awesome**, **Recharts**, **React Hook Form**, **Zod**, and **bcryptjs** password hashing.

---

## 1. Quick start

```bash
# 1. Install packages
npm install

# 2. Make sure MongoDB is running (local MongoDB or MongoDB Atlas)
#    Local default: mongodb://127.0.0.1:27017/foodbridge

# 3. Configure environment variables
cp .env.example .env.local
#    Edit .env.local and set MONGODB_URI and AUTH_SECRET (and GEMINI_API_KEY if you have one)

# 4. Check the database connection
npm run db:check

# 5. Load clearly-labelled sample demo data (CLEARS existing FoodBridge collections)
npm run seed

# 6. Start the app
npm run dev            # http://127.0.0.1:3000
# or a production build:
npm run build && npm run start
```

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server on `127.0.0.1:3000`. |
| `npm run build` / `npm run start` | Production build and production server. |
| `npm run lint` | ESLint (Next.js config). |
| `npm run seed` | Clear FoodBridge collections and load sample demo data. |
| `npm run db:check` | Ping MongoDB and print collection counts. |
| `npm run test:smoke` (`node scripts/smoke-test.mjs`) | HTTP smoke test of 149 checks against a running server. It changes data, so run `npm run seed` again afterwards. |

---

## 2. Environment variables

See `.env.example`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `AUTH_SECRET` | Yes | Secret used to sign the HTTP-only session cookie (HMAC‑SHA256). Use a long random value. |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public base URL, for example `http://localhost:3000`. Used in email and QR links. |
| `OPENROUTER_API_KEY` | Optional | Enables the AI features through OpenRouter. Used when set. Without any AI key, AI chat, description generation and AI insights return `503 AI_NOT_CONFIGURED`, and the food safety assistant falls back to its deterministic rules. |
| `OPENROUTER_MODEL` | Optional | Overrides the OpenRouter model (default `openrouter/free`, which picks a free model). |
| `GEMINI_API_KEY` | Optional | Alternative to OpenRouter (used only when `OPENROUTER_API_KEY` is empty). Enables the same AI features through Google Gemini. |
| `GEMINI_MODEL` | Optional | Overrides the Gemini model (default `gemini-flash-latest`). |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional | Upload food images to Cloudinary. Without them, uploads are saved to `public/uploads/`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional | Send verification and password-reset emails through Resend. Without them, links are shown in the API response only when development links are allowed. |
| `ALLOW_DEV_LINKS` | Optional | Set `true` to show verification and reset links in API responses when email is not delivered. Not for a public deployment. |
| `DEMO_ADMIN_EMAIL`/`DEMO_ADMIN_PASSWORD`, `DEMO_DONOR_EMAIL`/`DEMO_DONOR_PASSWORD`, `DEMO_WELFARE_EMAIL`/`DEMO_WELFARE_PASSWORD`, `DEMO_VOLUNTEER_EMAIL`/`DEMO_VOLUNTEER_PASSWORD` | Optional | Env-synced demo accounts (names only here; values live in the environment, never in source or docs). Unset volunteer pair = no demo volunteer created. |

Secrets are only read on the server. No API key is sent to the browser.

---

## 3. Sample data (development only)

`npm run seed` creates clearly labelled sample records and test accounts for
**local development and testing only**. Test credentials live in
`scripts/seed.mjs`; they are never shown in the production UI, and production
does not create or reset demo accounts (demo donor/welfare accounts are
suspended in production; see `lib/demoAdmin.js`). Never run the seed against
a production database.


Seeded sample helpers (development only):

- A **ready-for-pickup** donation for the seeded test donor → open **Pickup Status** to see the 6-digit code and QR code. Log in as the seeded test welfare organization → **Pickup Management / Pickup Verification** to verify it.
- A **picked-up** donation for the seeded test welfare organization → open **Distribution History** to record the distribution.
- A **pending organization** for the admin → **Organization Verification**.
- Donations spread over the last six months → **Impact**, **Admin Analytics**, **AI Insights**.

---

## 4. What is implemented

### Public website
- **Home**: editorial hero, animated impact statistics from the database, how it works, featured live donations, mission, AI features, donor and organization benefits, social impact, FAQ, final call to action.
- **About**, **Impact** (real monthly trend, categories, areas, totals), **Contact** (form saved to the database and shown to admins).
- **Available Food** listing with search, category, area, minimum quantity, sorting, pagination, and detail pages with an approximate area map. Exact addresses are never shown publicly.
- **AI Food Assistant** chat widget on public pages (answers platform questions through the server-side AI route).
- Auth pages: Login, Donor Register, Welfare Register, Forgot Password, Reset Password, Verify Email.

### Donor portal (`/donor`)
Overview with statistics, six-month trend chart, recent donations and activity · Add Food Donation (validation, timing and safety rules, AI description draft that the donor must review before publishing, AI food safety guidance, image upload, save draft or publish, live smart matching of verified organizations) · My Donations (search, filters, pagination, cancel) · Donation Details and Edit · Incoming Requests (view, approve with optional note, reject with note, one organization per donation) · Pickup Status (one-time 6-digit code and QR code, mark ready, generate new code, timeline) · Donation History · Profile Settings (profile, password change, email verification) · Notifications.

### Welfare portal (`/welfare`)
Overview with statistics, six-month request trend and ranked recommendations · Browse Available Food (search, category, area, minimum quantity, sorting) · Food Details with request form (approved organizations only) · My Requests (withdraw pending requests) · Accepted Donations (exact pickup address and donor contact revealed only after acceptance) · Pickup Management (timeline per pickup) · Pickup Verification (6-digit code or QR link, single use, expiry, attempt limit) · Distribution History (record full or partial distribution events with quantity, beneficiaries, location and method; remaining quantity is tracked and completion is a separate step) · Volunteers (assign approved volunteers to accepted requests, cancel assignments) · Organization Profile (edit details and documents, resubmit after rejection, password change) · Notifications.

### Volunteer portal (`/volunteer`)
Overview with rewards computed from delivered tasks · My Tasks (assigned → accepted → on the way → arrived → collected → delivered, contacts visible only while a task is live) · Task History · Profile (approval status is admin-controlled) · Notifications. Registration starts `pending` until an admin approves.

### Admin portal (`/admin`)
Overview (statistics, monthly analytics, verification queue, recent activity) · Donor Management (search, suspend with a required reason, reactivate) · Welfare Organization Management (filters, full detail view with documents) · Organization Verification (approve, or reject with a required note) · Donation Management (filters, status tabs, reject or cancel with a note; open requests and active pickup codes are closed automatically) · Request Management · Pickup Management (including awaiting-ready, active, used, expired, revoked; codes are never shown to admins) · Reports (CSV export for donations, organizations, requests and users with date filters) · Analytics (date filters, monthly trend, category, status, organization activity, area completion table) · AI Insights (verified facts from the database plus AI analysis, cached) · Notifications · Activity Logs plus contact messages · Volunteer Management (approve/reject/suspend/reactivate) · Distributions (all events with organization, remaining quantity, partial/full filter) · Reconciliation (read-only lifecycle inconsistency report with severity counts, search/filter and CSV download) · System Settings (contact details and dashboard announcement) and password change.

### Donation lifecycle
`draft → available → requested → accepted → ready_for_pickup → picked_up → completed`, plus `cancelled`, `rejected`, `expired`.

- Transitions are validated on the server and applied with atomic conditional updates (`findOneAndUpdate` with the expected status), so concurrent actions cannot produce conflicting or duplicate results.
- Approving one request atomically rejects the other pending requests for that donation.
- One request per organization per donation (unique index).
- One pickup code per donation. Marking ready again while active cleans up the previous code, so the old code/token stops working. Verification is a single-use atomic claim. A code cannot be verified twice.
- Lazy expiry closes donations past their pickup window and expires pickup codes.
- Each step writes timestamps on the donation/request and an entry in the activity log. Both parties receive notifications.

### Food safety rules (deterministic, enforced on the server)
- Preparation time cannot be in the future; the pickup window cannot start in the past.
- The pickup window must last at least 15 minutes and end within 7 days, at least 30 minutes from now.
- The food must still be within a category and storage time limit at the end of the pickup window (for example cooked meals at room temperature: 6 hours; hot holding: 4 hours; dairy at room temperature: 4 hours; refrigerated: 48 hours).
- Donors must acknowledge that details are accurate and the food is safe to donate.
- The platform never certifies food as safe. AI guidance can only add tips and raise the risk level; it can never lower the deterministic level.

### Security
- Session cookie `fb_session` is HTTP-only, SameSite=Lax, signed with HMAC‑SHA256, and expires after 7 days. A session becomes invalid when the password changes, the account is suspended, or the user record no longer exists. Roles are always read from the database.
- Server-side RBAC on every protected API and in each portal layout. Registration ignores any role sent by the browser; admin accounts cannot be self-registered.
- CSRF: `middleware.js` rejects mutating `/api/*` requests whose `Origin` does not match the app origin.
- Zod validation on every input; Mongoose schema validation; regex-escaped search; no user-controlled object injection into queries.
- Rate limiting on login, registration, password reset, contact, uploads, requests, pickup verification (20 attempts / 10 minutes per organization), AI calls and admin actions. (In-memory store: suitable for a single Node process.)
- Uploads: 5 MB limit, JPEG/PNG/WebP checked by magic bytes, randomised file names.
- Secure error messages: generic login error, no stack traces to clients. Security headers in `next.config.mjs`.
- Audit log for registrations, logins, donation lifecycle, requests, pickups, admin decisions, exports and settings changes.

### Database models
`User`, `DonorProfile`, `WelfareOrganization`, `VolunteerProfile`, `Donation` (2dsphere location index), `DonationRequest`, `PickupVerification`, `VolunteerAssignment`, `Distribution`, `Review`, `Notification`, `Conversation`, `Message`, `ActivityLog`, `PasswordResetToken`, `ContactMessage`, `Setting`. See `DATABASE_SCHEMA.md`.

---

## 5. Folder structure

```
app/
  (public)/        Home, about, available-food, available-food/[id], impact, contact
  (auth)/          login, register, register/donor, register/welfare, forgot-password, reset-password, verify-email
  donor/           Overview, donations/new, donations, donations/[id], donations/[id]/edit, requests, pickups, history, profile, notifications
  welfare/         Overview, browse, browse/[id], requests, accepted, pickups, verify, distribution, profile, notifications
  admin/           Overview, donors, organizations, verifications, donations, requests, pickups, reports, analytics, ai-insights, notifications, activity, settings
  api/             Auth, donations, requests, pickups, donor, welfare, admin, notifications, AI, contact, uploads, health
components/
  ui/ layout/ public/ dashboard/ forms/ charts/ ai/ anim/ map/ auth/ welfare/
lib/               mongodb, auth, api, validation, constants, foodSafety, lifecycle, shapes, permissions, notifications, activity, email, gemini, cloudinary, geo, csv, settings, rateLimit, serialize
models/            Mongoose models
services/          analyticsService, matchingService, aiService
scripts/           seed.mjs, db-check.mjs, smoke-test.mjs
middleware.js      CSRF origin check and portal cookie gate
```

---

## 6. AI features (server-side OpenRouter or Gemini)

All AI calls go through `lib/gemini.js` and `services/aiService.js`. OpenRouter (`OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL`) is used when its key is set; Google Gemini (`GEMINI_API_KEY`, optional `GEMINI_MODEL`) is the alternative. The API key stays on the server.

| Feature | Endpoint | Without an AI key |
| --- | --- | --- |
| AI Food Assistant chat | `GET/POST /api/ai/chat` | Chat returns `503` with code `AI_NOT_CONFIGURED`; the chat widget shows that AI is not configured. |
| AI Description Generator | `POST /api/ai/describe` | Returns `503 AI_NOT_CONFIGURED`. The donation form still works; the donor writes the description. |
| AI Food Safety Guidance | `POST /api/ai/safety` | Works without AI: deterministic flags, risk level, generic handling tips and the disclaimer (`aiUsed: false`). |
| AI Impact Insights | `GET/POST /api/ai/insights` (admin) | `GET` shows the verified database facts; `POST` returns `503 AI_NOT_CONFIGURED`. |
| Smart Donation Matching | `GET /api/donations/[id]/matches` | Ranking is deterministic and always available. The optional AI explanation is skipped; `aiError` explains why. |

Guardrails: the model only explains numbers given to it, never certifies food as safe, and never invents live data. Matches are ranked by distance from the pickup area, food-type fit, capacity, availability and urgency in `services/matchingService.js`.

---

## 7. Hackathon demo flow (about 7 minutes)

1. **Problem**: Karachi produces large amounts of surplus food while many families lack reliable meals.
2. **Home page**: point out live impact numbers (from MongoDB) and the featured donations.
3. **Donor**: log in as the seeded test donor → **Overview** → **Add Food Donation**. Fill the form, click **Generate with AI** (needs `OPENROUTER_API_KEY` or `GEMINI_API_KEY`), review and edit the description, run **AI safety check**, publish. Show **Smart matching** on the donation details page.
4. **Welfare organization**: log in as the seeded test welfare organization → **Browse Available Food** → open the new donation → send a request.
5. **Donor**: **Incoming Requests** → approve the request. Mention that other pending requests are closed automatically.
6. **Pickup**: as the donor open **Pickup Status** → **Mark ready** → show the 6-digit code and QR. Log in as the organization → **Pickup Verification** → enter the code → success. Show that a second attempt is rejected.
7. **Distribution**: as the organization open **Distribution History** → **Record distribution** → the donation becomes **Completed**.
8. **Admin**: log in as the admin account → **Overview** → **Organization Verification** (approve or reject `Rehmat Food Bank`) → **Analytics** → **Reports** (download a CSV) → **AI Insights** → **Activity Logs**.
9. **Social impact**: open the public **Impact** page and show the updated numbers.

If no AI key is configured, steps that use AI show a clear "AI not configured" state instead of failing silently.

---

## 8. Testing and QA

- `npm run lint` passes with no warnings.
- `npm run build` completes for the production build.
- `scripts/smoke-test.mjs` runs **149 HTTP checks** against a running server: public pages, privacy of addresses, auth, RBAC, CSRF, validation, registration (and that a browser-supplied `role: admin` is ignored), the full donation → request → approval → ready → code verification → distribution flow, duplicate prevention, QR verification, admin approval/suspension/moderation, CSV exports, analytics, settings, activity log, notifications, all dashboard pages for each role, and honest AI `503 AI_NOT_CONFIGURED` behaviour. All 149 pass.
- What was **not** verified in the original local test run: real AI responses, Cloudinary uploads and email delivery (no API keys were available); browser visual review at every viewport (the UI was checked by code review and page render checks, not by screenshots).

---

## 9. Known limitations

- **Optional services may not be configured**: OpenRouter/Gemini, Cloudinary and Resend. AI chat, AI descriptions and AI insights return `503 AI_NOT_CONFIGURED` until `OPENROUTER_API_KEY` (or `GEMINI_API_KEY`) is set. Uploads go to local `public/uploads/` (not suitable for serverless hosting). Without an email service, users do not receive verification or reset emails unless development links are enabled.
- **Rate limiting is in memory**. It works for a single Node process. A multi-instance deployment should use a shared store such as Redis.
- **Pickup codes/tokens are stored plaintext server-side** (`select:false`, never shown to admins/public), not hashed at rest.
- **Reconciliation is read-only**: it reports lifecycle inconsistencies with severities; it never auto-repairs records. Distribution events do not complete a donation by themselves — completion is the separate request-complete step.
- **Lazy expiry**: donations expire when lifecycle code runs during API requests (and during `npm run seed`). There is no background scheduler in this project.
- **Quantity is informational per listing**: a donation is accepted or rejected as one request; partial quantity splitting into several accepted organizations is not implemented. The requested quantity is recorded and checked against the listed quantity.
- **Karachi areas only**: locations are area-level coordinates from a fixed list. The map shows the approximate area circle; there is no geocoding or turn-by-turn directions.
- **No real-time push**: notification badges poll every 45 seconds.
- **Seed data is sample data** with fictional organizations and "Sample address" strings. Run `npm run seed` only in development.
- AI output quality depends on the configured OpenRouter or Gemini model and quota.

---

More documentation: `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `ROLE_PERMISSIONS.md`, `DONATION_WORKFLOW.md`, `PICKUP_WORKFLOW.md`, `DISTRIBUTION_WORKFLOW.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`.

## 10. Food safety notice

FoodBridge does not certify food as safe. Donors declare the details. Receiving organizations must inspect the food before accepting it. The safety checks on this platform reduce risk; they do not replace professional food safety judgment.

## FoodBridge 2.0 (2026-12-24)

White + green emerald redesign (obsidian/gold rejected by owner 2026-12-25, reverted same day), disputed lifecycle with status
history, hashed pickup codes with lockout and legacy migration,
food-safety declarations, notification categories/preferences, abuse
reports and disputes with admin queues, admin health/AI-usage/platform
config, gamification with certificates, mode-labelled AI with basic
fallback, demand/matching/fraud/report endpoints, privacy-aware maps,
`/transparency`, and regenerated PWA icons (green/white). See `AUDIT_REPORT.md`,
`FEATURE_STATUS.md`, `IMPLEMENTATION_PLAN.md` and `CHANGELOG.md` for the
honest status, including blockers: email (Resend) and Cloudinary are not
configured, Gemini is age-verification blocked (OpenRouter is used),
maintenance mode is stored but not enforced, and caches/rate limits are
per-process with opportunistic (non-cron) sweeps.
