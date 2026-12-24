# FOODBRIDGE — Deployment

## Stack & hosting

- Next.js App Router (JavaScript/JSX only), MongoDB/Mongoose, Tailwind CSS,
  Font Awesome, GSAP, Recharts, Leaflet/OpenStreetMap.
- Production: Vercel, Git-linked to the repository's `main` branch; pushes
  to `main` auto-deploy. Database: MongoDB Atlas (database `foodbridge`),
  accessed by a least-privilege user with read/write on that database only.
- PWA: `public/manifest.webmanifest` + `public/sw.js`; icons are generated
  by `scripts/generate-pwa-icons.mjs` (`prebuild`). Installed apps may cache
  an old icon/UI until reinstall/hard refresh.

## Environment variables (names only — values never in the repo)

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `AUTH_SECRET` | Yes | Signs session cookies (long random value). |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public base URL for email/QR links. |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` | Optional | Live AI provider (free models by default). |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Optional | Alternative AI provider; currently blocked (no key). |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Optional | Image uploads; without them uploads go to local `public/uploads/` (not suitable for serverless). |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional | Email delivery; currently unconfigured, so verification/reset emails are not sent. |
| `ALLOW_DEV_LINKS` | Optional | Development only: surface verification/reset links in responses. Never enable in real production. |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` | Optional | Env-synced demo admin account. |
| `DEMO_DONOR_EMAIL` / `DEMO_DONOR_PASSWORD` | Optional | Env-synced demo donor account. |
| `DEMO_WELFARE_EMAIL` / `DEMO_WELFARE_PASSWORD` | Optional | Env-synced demo welfare account. |
| `DEMO_VOLUNTEER_EMAIL` / `DEMO_VOLUNTEER_PASSWORD` | Optional | Env-synced pre-approved demo volunteer; unset = no account created. |
| `SMOKE_BASE_URL` | Optional | Target URL for the smoke-test script. |

Set production values in Vercel environment settings (Production +
Preview); local values in `.env.local` (start from `.env.example`).
Demo accounts are created/reactivated and password-synced from these
variables on server start (`lib/demoAdmin.js`) — rotate them like real
credentials and never commit or document their values.

## Local run

```bash
npm install
cp .env.example .env.local   # set MONGODB_URI and AUTH_SECRET
npm run db:check
npm run seed                 # development only; clears collections
npm run dev                  # http://127.0.0.1:3000
# or: npm run build && npm run start
```

## Release checklist

1. `npm run lint` clean; `npm run build` passes.
2. Smoke test against a disposable database/server; re-seed afterwards.
3. Verify env vars in Vercel (names above); confirm no secret is committed.
4. After deploy: public pages 200, role logins land correctly,
   unauthenticated admin API 401, AI chat answers (OpenRouter) or returns
   honest `503 AI_NOT_CONFIGURED`, browse/search returns live donations.
5. Check admin reconciliation report for critical/high issues.

## Honest limits

- Rate limiting is in-memory per instance (see [SECURITY.md](SECURITY.md)).
- No background scheduler/cron: expiry runs lazily during requests.
- Email delivery unconfigured; Gemini blocked; OpenRouter free tier can
  rate-limit AI calls.
- Local-upload fallback does not persist on serverless hosting — configure
  Cloudinary for production uploads.

## 2.0 deployment notes

- Same Vercel project serves production; the demo deployment is a
  separate project/database (`DEMO_MODE` + `NEXT_PUBLIC_DEMO_MODE`,
  demo DB name must contain "demo" or boot hard-fails).
- `prebuild` regenerates PWA icons/splashes (obsidian/gold) into
  `public/icons/`; binary icons are not committed.
- Required env: `MONGODB_URI`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`.
  Optional: `OPENROUTER_API_KEY`/`OPENROUTER_MODEL` (AI; basic fallback
  without it), `GEMINI_API_KEY` (blocked by age verification),
  `CLOUDINARY_*` (uploads; local-disk fallback does not persist on
  Vercel), `RESEND_API_KEY` + `EMAIL_FROM` (email; unconfigured),
  demo-only `DEMO_*` variables on the demo deployment only.
- Cold starts: first request pays Mongo connect + expiry sweep; public
  stats are cached 60s per instance. Verify homepage timing after each
  deploy (target ~1.3s warm).
