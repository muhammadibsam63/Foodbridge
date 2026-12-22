# FOODBRIDGE

**Rescue Food. Reduce Waste. Feed Hope.**

FOODBRIDGE is an AI-powered food donation and welfare management platform for
Karachi, Pakistan. It connects surplus food from donors (individuals,
restaurants, hotels, bakeries, caterers, grocers) with admin-verified welfare
organizations, with a full donation lifecycle, one-time pickup verification
codes, notifications, analytics, and AI assistance grounded in real data.

## Tech stack

- Next.js (App Router), JavaScript / JSX only — no TypeScript
- MongoDB + Mongoose
- Tailwind CSS, Plus Jakarta Sans + Inter, Lucide icons
- GSAP + ScrollTrigger (reduced-motion respected)
- Recharts analytics
- React Hook Form + Zod validation
- bcrypt password hashing, secure HTTP-only cookie sessions (JWT via `jose`)
- Google Gemini API (primary AI provider) with OpenRouter as secondary
  provider, both server-side only — see "AI providers" below
- Cloudinary for image uploads when configured (local storage fallback in dev)

## Quick start (local demo, zero env setup)

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The included `.env.local` is a **demo-only** environment: with no
`MONGODB_URI` set, local development uses an in-memory MongoDB
(`mongodb-memory-server`, devDependency) seeded with clearly labelled sample
Karachi listings and demo donor / welfare / admin accounts. Data resets when
the server restarts. Sample listings are badged "Sample listing" in the UI and
impact figures disclose when sample records are included.

Demo account credentials are intentionally **not** printed in this README or
the UI; they live only in the demo `.env.local` (`DEMO_*` variables) and are
used to seed the in-memory database. Change or remove them for any real use.

## Production setup

Production **requires** real environment variables and will refuse to use the
in-memory database. Set these in your hosting provider (never in chat, never
committed):

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string. A `foodbridge` database has been prepared in the existing LuxoraDB Atlas cluster with a scoped `foodbridge_app` user (readWrite on `foodbridge` only); the URI/password is reset and placed directly into hosting env at deploy time. |
| `GEMINI_API_KEY` | Google Gemini API key (primary AI provider). Currently blocked by Google account age verification, not by code — the integration is ready and activates automatically when the key is set. |
| `OPENROUTER_API_KEY` | OpenRouter API key (secondary/live AI provider until Gemini is available). Created at deployment time and placed directly into hosting env. |
| `OPENROUTER_MODEL` | OpenRouter model id. Default `openrouter/free`. |
| `AUTH_SECRET` | Long random secret for signing session cookies. |
| `NEXT_PUBLIC_APP_URL` | Public URL of the deployed app. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Optional image uploads. Without them, uploads are stored on the server filesystem (not durable on serverless hosting). |

See `.env.example`.

For the first production admin, seed one admin user directly in the database
(admin accounts cannot be self-registered, by design), or run once against
Atlas with `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` set and then rotate the
password and remove the demo variables.

## AI providers

All AI runs server-side through `lib/gemini.js`:

1. **Google Gemini** (`GEMINI_API_KEY`, model `gemini-2.0-flash` by default) —
   primary provider per the product spec.
2. **OpenRouter** (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL=openrouter/free`) —
   secondary provider, used when no Gemini key is configured or Gemini fails.
   This is the live provider until Google age verification allows a Gemini key.
3. **Basic mode** — when neither key is set, endpoints answer from platform
   facts and database aggregates only.

Every AI response is labelled with the provider that actually answered
("Powered by Google Gemini", "Powered by OpenRouter …", or "Basic mode …").
Fallback output is never presented as Gemini/OpenRouter output.

AI features: food assistant chatbot, smart matching explanations (ranking is
deterministic from DB records — distance, category, capacity; AI only
explains), donation description generator (donor reviews before publishing),
impact insights from real aggregates, and educational food-safety guidance.
**AI never certifies food as safe** and never invents availability or statistics.

## Roles & workflows

- **Donor** — overview, add/edit/cancel donations (AI description + safety
  guidance, image upload), incoming requests (accept reserves quantity
  atomically), pickup status, history, profile, notifications.
- **Welfare Organization** — overview with smart recommendations, browse food
  (search/category/area/quantity filters), request food (verified orgs only),
  accepted donations, pickup management timeline, pickup verification with
  one-time 6-digit codes, distribution history, organization profile,
  notifications.
- **Admin** — overview, donor management (suspend/reactivate), organization
  management, verification queue (approve/reject with notes), donation /
  request / pickup management, CSV report exports, analytics charts, AI
  insights, notifications, activity logs, persisted system settings.

Donation lifecycle: Draft → Available → Requested → Accepted → Ready for
Pickup → Picked Up → Completed (plus Cancelled / Rejected / Expired), with
server-side transition validation, atomic quantity reservation, audit history
on every record, and duplicate-pickup prevention.

Privacy: public listings show only the approximate Karachi area. The exact
pickup address is disclosed only to the accepted organization (and owner/admin).

## Architecture

```
app/
  (public)/     Home, About, How It Works, Available Food, Impact, Contact
  (auth)/       Login, Register (donor/welfare), Forgot/Reset, Verify email
  donor/  welfare/  admin/     Role portals (middleware + server RBAC)
  api/          Auth, donations, requests, pickups, dashboard, admin,
                notifications, contact, upload, ai/*
components/     ui, layout, public, dashboard, forms, charts, ai
lib/            mongodb, auth, permissions, gemini (AI service), validation,
                constants (Karachi areas/categories), rate limiting, seed
models/         User, DonorProfile, WelfareOrganization, Donation,
                DonationRequest, PickupVerification, Notification,
                Conversation, Message, ActivityLog, PasswordResetToken,
                ContactMessage, SystemSetting
services/       matching (deterministic ranking), serializers
middleware.js   Role-area route protection
scripts/        smoke-test.mjs — end-to-end API/workflow tests
```

## Testing

```bash
npm run lint
npm run build
npm run dev            # terminal 1
npm run test:smoke     # terminal 2 — 64 end-to-end checks
```

Smoke tests cover: public pages, stats, registration, email verification,
admin self-registration rejection, AI endpoints + mode labelling, donation
creation/validation, unverified-org blocking, admin verification, request →
accept → pickup code → verify → duplicate rejection, notifications, CSV
export, AI insights, forgot/reset (single-use), logout, and role denials.

## Hackathon demo flow

1. Explain Karachi's food wastage problem (home hero + mission).
2. Introduce FoodBridge — Rescue Food. Reduce Waste. Feed Hope.
3. Log in as a donor and submit a food donation.
4. Show the AI-generated description and safety guidance (review before publish).
5. Log in as an approved welfare organization; show smart recommendations.
6. Discover and request the donation.
7. Show donor approval and the one-time pickup code notification.
8. Demonstrate pickup verification (and duplicate-code rejection).
9. Show admin analytics, verification queue and AI insights.
10. Close on impact: real database numbers on the Impact page.

Sample data is clearly labelled wherever it appears.

## Honest limitations / not tested without credentials

- **Live MongoDB Atlas**: not tested — no connection URI was available during
  the build (by design; it goes straight into hosting env at deploy time).
  All verification ran against in-memory MongoDB with the same Mongoose models.
- **Live Gemini**: not tested — Google AI Studio is blocked by account age
  verification. Code path is implemented; basic-mode fallback was tested.
- **Live OpenRouter**: not tested — the key is created at deployment time.
  Code path is implemented behind the same interface; fallback was tested.
- **Cloudinary uploads**: not tested without credentials. Local filesystem
  upload fallback was implemented and validated (type/size checks).
- **Email delivery**: no email provider is configured. Verification/reset
  tokens are real, hashed and single-use; in development the UI honestly
  shows a development link instead of pretending an email was sent. Wire a
  provider (e.g. Brevo/Resend) for production email.
- **Real devices**: layouts were verified in Chromium emulation at
  1440px and 390px (plus responsive design for 1280/1024/768/360), not on a
  physical phone.
- Rate limiting is in-memory (per instance); use a shared store for
  multi-instance production. Realtime updates use page refresh/notifications,
  not WebSockets. Map features use Karachi area data + haversine distance
  ranking rather than an embedded map with private pins.

## Security notes

Server-side RBAC on every sensitive API, Zod validation, NoSQL-injection-safe
queries (no raw user objects in queries, escaped search regex), bcrypt
hashing, HTTP-only SameSite cookies, hashed single-use reset/verification/
pickup tokens, suspended-account blocking, upload type/size validation,
audit logging of admin actions, and no secrets in the repository.
