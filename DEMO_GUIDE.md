# FoodBridge — Demo Guide

How to run FoodBridge as an isolated presentation environment: demo banner,
one-tap demo role logins, seeded presentation data, and one-click reset —
without ever touching real production data.

> **Golden rule:** demo mode runs in its **own deployment** (or a local run)
> against its **own database** (`foodbridge_demo`). Never enable demo mode on
> the production deployment, and never point demo mode at the production
> database.

---

## 1. What demo mode changes

When demo mode is on, the app shows:

| Surface | Behaviour |
| --- | --- |
| Every page | Slim gold **DEMO MODE** banner at the very top: “Presentation data only. Real production data is not affected.” |
| `/login` | Role cards switch to the isolated demo accounts (see §4) under a **Demo Environment** heading |
| `/demo-guide` | Public presentation guide: roles, journey, scenarios A–D (linked from the banner and footer) |
| Admin sidebar | **Demo Controls** link (`/admin/demo`) with data counts, Seed and Reset |
| Database | All reads/writes go to the demo database only |

When demo mode is **off**, none of this appears: no banner, no footer link,
no sidebar link, and the login cards are the existing production ones.
`/admin/demo` stays reachable by URL and honestly reports “Demo mode is off”
with setup instructions.

---

## 2. Environment variables

Set these on the **demo deployment only** (Vercel project for the demo, or
`.env.local` for a local run). No real secrets belong in this file or in git.

```bash
# Server-only switch: enables demo DB isolation and the seed/reset API.
DEMO_MODE=true

# Public switch: banner, demo login cards, Demo Guide / Demo Controls links.
# NEXT_PUBLIC_* values are inlined at build time — redeploy after changing.
NEXT_PUBLIC_DEMO_MODE=true

# Isolated demo database. The database name MUST be foodbridge_demo
# (or another clearly non-production name). Use a dedicated DB user whose
# permissions are limited to this database only.
DEMO_MONGODB_URI=mongodb+srv://<demo-user>:<password>@<cluster>/foodbridge_demo?retryWrites=true&w=majority

# Optional: override the shared demo-only password (see §4). If you change
# it, set the matching value for the demo seed as well, then re-seed/reset.
NEXT_PUBLIC_DEMO_PASSWORD=demo1234
```

Keep the normal required variables (`AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, …)
set for the demo deployment as usual, with values that belong to the demo
environment — do not reuse the production `AUTH_SECRET`.

**Both flags together:** `DEMO_MODE` without `NEXT_PUBLIC_DEMO_MODE` isolates
the data but shows no demo UI; `NEXT_PUBLIC_DEMO_MODE` without `DEMO_MODE`
shows the UI but the seed/reset API must refuse to run. Always set both.

---

## 3. Setup

### Option A — separate demo deployment (recommended for sharing)

1. Create a `foodbridge_demo` database in MongoDB Atlas and a dedicated user
   with `readWrite` on **that database only**.
2. Create a separate Vercel project from the same repo (do not reuse the
   production project), or add a Preview environment with its own variables.
3. Set the variables from §2 on that project/environment only.
4. Deploy. Open the demo URL — the gold DEMO MODE banner must be visible.
5. Seed the data (§5), then sign in with a demo role card (§4).

### Option B — local run

```bash
cp .env.example .env.local   # then edit .env.local; never commit it
# add the §2 variables, with DEMO_MONGODB_URI pointing at foodbridge_demo
npm install
npm run dev
```

Open <http://localhost:3000> and confirm the DEMO MODE banner is showing
before presenting.

---

## 4. Demo accounts

Created by the demo seed, **only in the demo database**. One tap on a login
card fills the form and signs in; to switch roles, sign out from the profile
menu and tap the next card.

| Role | Email | Password | Dashboard |
| --- | --- | --- | --- |
| Admin | `admin@demo.foodbridge.pk` | `demo1234` | `/admin` |
| Donor | `donor@demo.foodbridge.pk` | `demo1234` | `/donor` |
| Welfare Organization | `welfare@demo.foodbridge.pk` | `demo1234` | `/welfare` |
| Volunteer | `volunteer@demo.foodbridge.pk` | `demo1234` | `/volunteer` |

`demo1234` is a **demo-only** password. It is not used by any production
account. If the demo link will be shared publicly, change it via
`NEXT_PUBLIC_DEMO_PASSWORD` (and the matching seed value) and reset the demo
data so the accounts pick up the new password.

---

## 5. Seed and reset

### From the UI (normal way)

Sign in as the demo Admin → **Demo Controls** in the sidebar (`/admin/demo`):

- **Seed demo data** — creates any missing demo accounts and sample records.
  Existing demo records are kept.
- **Reset demo data** — deletes all demo records and restores the original
  presentation data. **Do this before every presentation** so every audience
  sees the same clean starting point.

Both actions ask for confirmation first and report success or the exact
error. The page also shows live counts (users, donations, requests, pickups,
distributions, organizations) so you can confirm the data is ready.

### From the API

The UI calls the admin demo endpoint (admin session required, demo mode
enforced server-side):

```bash
# Current demo status and counts
curl https://<demo-host>/api/admin/demo --cookie "<admin session cookie>"

# Seed / reset
curl -X POST https://<demo-host>/api/admin/demo \
  -H "Content-Type: application/json" \
  --cookie "<admin session cookie>" \
  -d '{"action":"seed"}'    # or {"action":"reset"}
```

### ⚠️ Do not use the legacy seed script for demos

`npm run seed` (`scripts/seed.mjs`) is the old sample-data loader: it
**clears every collection in whatever database `MONGODB_URI` points at**.
Never run it against production, and do not use it to prepare a presentation —
use Demo Controls / the demo API above, which are confined to
`foodbridge_demo`.

---

## 6. Presentation script (about 10 minutes)

Open `/demo-guide` in a second tab — it mirrors this script for the audience.

1. **Set the scene (1 min).** Home page: “Rescue Food. Reduce Waste. Feed
   Hope.” Point at the DEMO MODE banner — everything shown is presentation
   data; production is untouched.
2. **Donor lists food (2 min).** Login → tap **Donor**. Add a donation
   (item, quantity, pickup window). Note the automatic safety checks.
3. **Welfare requests it (2 min).** Sign out → tap **Welfare Organization**.
   Browse available food, open the new donation, send a request.
4. **Donor accepts (1 min).** Sign out → **Donor** → Incoming Requests →
   accept. Show that the exact address and one-time pickup code are shared
   only after acceptance.
5. **Volunteer delivers (1 min).** Sign out → **Volunteer**. Show the
   assigned task: collect from donor, deliver to the organization.
6. **Verified pickup + distribution (2 min).** Sign out → **Welfare
   Organization**. Verify the pickup with the code (try a wrong code first
   to show error handling), then record the distribution.
7. **Admin command center (1 min).** Sign out → **Admin**. Show the
   donation/request/pickup/distribution, Analytics, and Organization
   Verification. Finish on **Demo Controls**: “and one click resets
   everything for the next audience.”

**Shorter variants:** Scenario B (organization verification), C (pickup
verification) and D (impact & analytics) on `/demo-guide` each take about
3 minutes.

**Before you start:** Reset demo data (§5), confirm the banner is visible,
and keep the four role cards one sign-out away. If the audience will try it
themselves, share only the demo URL — never production links or credentials.

---

## 7. Security precautions

- **Separate everything:** separate deployment, separate database
  (`foodbridge_demo`), separate DB user limited to that database, separate
  `AUTH_SECRET`. Demo mode must never be enabled on production.
- **Server-side enforcement:** seed/reset must require the server-only
  `DEMO_MODE=true` (and an admin session), not just the public
  `NEXT_PUBLIC_DEMO_MODE` flag, which anyone can see in the page source.
- **Demo password is public by design** (it is printed on the login cards).
  That is safe only because the accounts exist solely in the demo database
  with presentation data. Never reuse it — or any demo credential — in
  production, and rotate it if the demo link is shared widely.
- **No real data in the demo:** do not copy production records, real phone
  numbers, addresses or emails into `foodbridge_demo`. Sample data must stay
  clearly fictional.
- **No secrets in git:** `DEMO_MONGODB_URI` and friends live only in the demo
  deployment’s env settings or a local `.env.local`. This guide intentionally
  contains placeholders only.
- **Email/AI keys:** if the demo deployment needs email or AI features, use
  separate, low-privilege keys so demo traffic can never affect production
  quotas or send mail as the real service.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| No DEMO MODE banner | `NEXT_PUBLIC_DEMO_MODE` not set, or set after the build | Set it to `true` and **redeploy/rebuild** (public vars are inlined at build time) |
| Banner shows, but login cards are the production ones | Old build cached, or `NEXT_PUBLIC_DEMO_MODE` differs between build and runtime | Redeploy; hard-refresh the login page |
| Demo role login fails (“invalid credentials”) | Demo data not seeded yet, or password changed without re-seeding | Admin → Demo Controls → **Seed** (or **Reset** after a password change) |
| `/admin/demo` says “Demo mode is off” | `NEXT_PUBLIC_DEMO_MODE` is not `true` in this deployment | You are probably on production — switch to the demo deployment; do not enable demo mode on production |
| Seed/Reset returns an error | `DEMO_MODE` (server flag) missing, or `DEMO_MONGODB_URI` wrong/unreachable | Check both server vars on the demo deployment, confirm the DB user can access `foodbridge_demo`, read the exact error shown on the page |
| Counts look stale after seeding | Page loaded before the action finished | Reload Demo Controls; counts are fetched fresh on load |
| Data from a previous presentation is still there | Reset was skipped | Admin → Demo Controls → **Reset demo data**, then verify the counts |
| Demo changes appear in production (or vice versa) | **Stop presenting.** The demo deployment is pointing at the wrong database | Check `DEMO_MONGODB_URI` database name is `foodbridge_demo` and that production has no demo vars set; fix before continuing |

---

*Related: `/demo-guide` (audience-facing guide), `lib/demoMode.js` (flag
helpers), `components/demo/` (banner + demo accounts).*
