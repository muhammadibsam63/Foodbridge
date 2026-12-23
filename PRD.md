# FOODBRIDGE — Product Requirements Document (PRD)

**Product:** FOODBRIDGE — AI-powered food donation and welfare management platform for Karachi, Pakistan
**Tagline:** Rescue Food. Reduce Waste. Feed Hope.
**Live:** https://foodbridge-ten-eta.vercel.app
**Repository:** https://github.com/muhammadibsam63/Foodbridge
**Status:** Live hackathon/demo build (December 2026)

---

## 1. Product Overview

FOODBRIDGE connects people and businesses that have surplus food with verified welfare organizations that distribute food to people in need. Donors publish available food with quantity, category, pickup area, and a pickup window. Verified welfare organizations discover and request that food. The donor approves a request, the organization collects the food using a one-time pickup verification code, and the donation is completed with a full audit trail. An admin verifies organizations, moderates activity, and monitors platform impact through analytics and reports.

AI assists at every step — a food assistant chatbot, smart donation matching, AI-generated donation descriptions, impact insights, and food-safety guidance — but the database is always the source of truth. AI never invents availability and never certifies food as safe.

## 2. Problem

- Restaurants, caterers, bakeries, event organizers, and households in Karachi regularly have surplus cooked and packaged food that is thrown away.
- Welfare organizations, orphanages, shelters, and community kitchens struggle to source enough food consistently, and coordination today happens over phone calls and chat messages with no tracking.
- There is no trusted, structured way to match surplus food to verified organizations quickly, confirm pickup, and measure the impact.

## 3. Goals

1. Make donating surplus food take minutes, not phone calls.
2. Ensure only admin-verified welfare organizations can request food.
3. Make every donation traceable from posting to pickup to distribution.
4. Use AI to reduce friction (descriptions, matching, guidance) without replacing human judgment.
5. Give admins real, database-driven visibility into activity and impact.

### Non-Goals

- No payments, commerce, or food sales.
- No delivery fleet/logistics management (organizations collect food themselves).
- No public exposure of exact pickup addresses or private contact details.
- No AI certification of food safety.
- No native mobile apps in this version (responsive web only).

## 4. Target Users and Personas

| Persona | Who they are | What they need |
| --- | --- | --- |
| **Donor** | Restaurant, bakery, caterer, event host, or household with surplus food | Post food quickly, choose who receives it, confirm pickup, see their impact |
| **Welfare Organization** | Registered NGO, orphanage, shelter, community kitchen | Find suitable nearby food, request it, coordinate pickup, record distribution |
| **Volunteer** | Approved community helper with transport | Accept assigned collection/delivery tasks, update task status, earn computed achievements |
| **Admin** | Platform operator | Verify organizations and volunteers, moderate users/donations, review distributions/reconciliation, monitor impact, export reports |

## 5. Roles and Permissions

Exactly four roles exist (donor, welfare, volunteer, admin). Nobody can self-register as Admin; volunteers self-register into a `pending` profile that an admin must approve before assignment.

| Capability | Donor | Welfare Organization | Volunteer | Admin |
| --- | :---: | :---: | :---: |
| Browse public site and available food | ✅ | ✅ | ✅ | ✅ |
| Create/edit/cancel own donations | ✅ | — | — | Moderate |
| Request a donation | — | ✅ (only after admin verification) | — | — |
| Approve/reject requests on own donations | ✅ | — | — | — |
| Verify pickup with one-time code | Issues code | Enters code | — (task status only) | View (never sees codes) |
| Verify/reject welfare organizations | — | — | — | ✅ |
| Suspend/reactivate users | — | — | — | ✅ |
| Assign volunteers / advance tasks | — | Assign own | Advance own | — |
| Record distributions | — | ✅ own | — | View all |
| Approve volunteers, distributions list, reconciliation | — | — | — | ✅ |
| Platform analytics, reports, CSV export | — | — | — | ✅ |
| Notifications | ✅ | ✅ | ✅ | ✅ |

Rules:

- A welfare organization must be **approved by an admin** before it can request donations. Pending or rejected organizations see their status and can update/reapply from their profile.
- Suspended accounts cannot sign in or act.
- Role is always enforced on the server; the browser is never trusted for authorization.

## 6. User Stories

**Donor**

- As a donor, I can register and sign in so my donations are tied to my account.
- As a donor, I can publish a donation with category, quantity, preparation time, pickup window, storage conditions, photo, and approximate area.
- As a donor, I can generate an AI description and review/edit it before publishing.
- As a donor, I receive notifications when organizations request my food, and I can approve or reject each request with a note.
- As a donor, I get a one-time pickup code to share with the approved organization and can see pickup status and history.

**Welfare Organization**

- As an organization, I can register with my registration details and documents, and track my verification status.
- As a verified organization, I can browse/search/filter available food by category, area, and quantity, and see ranked recommendations.
- As an organization, I can request a donation with quantity and collection details.
- As an organization, after approval I can see the exact pickup address, collect the food, and confirm pickup with the 6-digit code.
- As an organization, I can record distribution and view my distribution history.

**Admin**

- As an admin, I can review pending organizations with their details/documents and approve or reject them with a note.
- As an admin, I can manage donors, organizations, donations, requests, and pickups.
- As an admin, I can see KPIs, trends, AI insights, activity logs, and export CSV reports.
- As an admin, every action gives visible feedback: loading state, success confirmation, or the real error reason.

**Visitor**

- As a visitor, I can learn how FoodBridge works, browse available food (approximate area only), see real impact numbers, and contact the team.

## 7. Functional Requirements

### 7.1 Public Website

- **Home:** sticky navigation, hero ("Good Food Deserves a Better Destination."), Donate Food / Explore Donations calls to action, featured donations from the database, database-driven impact stats, how-it-works summary, AI introduction, donor/welfare benefits, FAQ, final CTA, footer.
- **About** and **How It Works** pages explaining the mission and the rescue process.
- **Available Food:** search plus category/area filters; donation detail view. Only approximate pickup area is public.
- **Impact:** database-driven metrics and charts (monthly donations, categories, areas).
- **Contact:** working form stored in the database and visible to admins.
- **AI Food Assistant:** chat available on public pages, answering from platform knowledge and real data.

### 7.2 Authentication and Accounts

- Login, donor registration, welfare organization registration (4-step flow: account type → account details → donor/organization details → review), forgot/reset password, email verification, account-status pages (pending/approved/rejected), unauthorized page.
- Passwords hashed with bcrypt; sessions are signed, HTTP-only cookies with expiry; logout invalidates the session cookie.
- Rate limiting on sensitive auth endpoints; secure, non-enumerating error messages.
- Admin accounts are provisioned by the platform, never self-registered.

### 7.3 Donor Portal

- Overview with real stats, charts, pending-request alerts, quick actions, recent activity.
- Add Donation: title, category, quantity + unit, preparation time, pickup window, storage conditions, photo upload, pickup area/address, special instructions, safety acknowledgement; AI description generation with donor review; preview before publish; draft support.
- My Donations: search, filter, pagination, edit, cancel, publish draft.
- Donation detail with lifecycle progress, smart-matching suggestions, and audit trail.
- Incoming Requests: approve (atomic quantity reservation) or reject with a note.
- Pickup Status: one-time code display/copy, pickup progress.
- History, Profile Settings, Notifications (read/unread, badge).

### 7.4 Welfare Portal

- Overview with verification state, recommended donations, request/pickup summaries.
- Browse Available Food: search, category/area/quantity filters, sorting, rich donation cards.
- Food detail + request form (quantity, collection notes, pickup contact, vehicle type).
- My Requests with status timeline; Accepted Donations.
- Pickup Management and Pickup Verification (6-digit one-time code entry).
- Distribution History with full/partial distribution events (quantity, beneficiaries, location, method), remaining-quantity tracking, and a separate completion step.
- Volunteers: browse approved volunteers and assign/cancel collection tasks for accepted requests.
- Organization Profile: details, preferred categories, documents, verification progress, reapply after rejection.
- Notifications.

### 7.5 Admin Portal

- Overview: KPIs, donation trend chart, verification queue, recent donations/requests, activity feed.
- Donor Management and Welfare Organization Management (search, suspend/reactivate with confirmation).
- Organization Verification: pending/approved/rejected tabs with real counts, detail view with document preview, approve/reject with confirmation and toast feedback.
- Donation, Request, and Pickup Management (including pickup method/code status).
- Reports with CSV exports and contact messages; Analytics with date range; AI Insights from real aggregates.
- Volunteer Management (approve/reject/suspend/reactivate), Distributions overview (partial/full), and a read-only Reconciliation report (severity counts, search/filter, CSV).
- Notifications, Activity Logs (audit trail), System Settings persisted in the database.

### 7.6 Notifications

In-app notifications for: new request, request approved/rejected, pickup instructions, pickup verified, donation completed/expired, organization verification outcome, and account events. Each notification has read/unread state, history, an unread badge, and a link to the relevant screen.

### 7.7 Location and Privacy

- Karachi-area based discovery with distance-aware ranking.
- Public pages show approximate pickup area only.
- Exact pickup address and contact details are disclosed only to authorized participants after a request is accepted.

## 8. Donation Lifecycle

States: **Draft → Available → Requested → Accepted → Ready for Pickup → Picked Up → Completed**, with **Cancelled**, **Rejected**, and **Expired** as terminal outcomes.

Requirements:

- Every transition is validated on the server against an allowed-transition map.
- Approving a request atomically reserves quantity so two organizations cannot be promised the same food (conflicts return an error, not a silent overwrite).
- Pickup uses a one-time 6-digit code with expiry; duplicate verification is rejected.
- Donations whose pickup window passes are expired automatically and their open requests are closed, with notifications to both sides.
- Every state change records timestamps and an audit/activity entry.

## 9. AI Requirements and Guardrails

| Feature | Requirement |
| --- | --- |
| Food Assistant chatbot | Answers questions about donating, requesting, and using FoodBridge; replies in the asker's language; interface text stays basic English |
| Smart Donation Matching | Deterministic database filtering/ranking (category, area/distance, quantity, timing) is the source of truth; AI may explain a match but must never invent availability |
| Description Generator | Produces a draft description from donor inputs; donor must review/edit before publishing |
| Impact Insights | Generated only from actual aggregated database data |
| Food Safety Guidance | Educational guidance only (storage, timing, handling). **Must never certify food as safe** |

Guardrails:

- AI runs server-side only; API keys never reach the browser.
- The live provider is OpenRouter (free models). A Google Gemini code path is ready and activates when a Gemini key is configured; Gemini is currently blocked by Google account age verification, not by code.
- When no provider key is configured, AI endpoints fail honestly (or return clearly-labelled basic guidance) instead of fabricating answers.
- Sample/demo data, where shown, is labelled as sample; statistics are never fabricated.

## 10. UX and Design Requirements

- Light-first premium emerald design: Deep Forest `#075C42`, Emerald `#12865A`, Fresh Green `#20A66A`, Mint `#E8F7EF`, Warm White `#FAFCF9`, white surfaces, soft borders. Green is an accent, not every section's background.
- Plus Jakarta Sans for headings/brand, Inter for body/UI.
- Font Awesome icons consistently across navigation, dashboards, and actions; no emoji icons.
- GSAP + ScrollTrigger animations: tasteful reveals, counters, and transitions; respects `prefers-reduced-motion`; content must never be hidden if animation fails.
- Every visible control must work — no dead buttons or placeholder links.
- Every admin/donor/welfare action shows feedback: loading/disabled state on click, success toast, and the actual error reason on failure.
- Designed empty states, skeletons, confirmation dialogs, and form validation messages throughout.

## 11. Non-Functional Requirements

- **Security:** server-side role-based access control on every sensitive API; Zod validation on inputs; NoSQL-injection-safe queries; CSRF-aware cookie handling (cross-site mutating API calls blocked); rate limiting; hashed passwords and hashed single-use reset/verification tokens; secrets only in environment variables; audit logging; secure error messages.
- **Performance:** optimized images, lazy below-the-fold content, no layout shift, server components by default.
- **Accessibility:** labelled form fields, visible focus states, keyboard-operable controls, sufficient contrast.
- **Responsive:** intentionally designed layouts verified at 360/390 px mobile, tablet, and 1440 px desktop widths with no horizontal overflow.
- **Data integrity:** MongoDB is the persistent store; no localStorage as a database; atomic conditional updates for quantity reservation and expiry.

## 12. Success Metrics

- Donations published and completed per month; pickup completion rate.
- Verified welfare organizations and their request approval rate.
- Quantity of food rescued (by unit) and estimated distributions recorded.
- Time from donation published → requested → picked up.
- Expired-donation rate (lower is better; indicates matching speed).

## 13. Demo Flow (Hackathon)

1. Present the Karachi food-waste/hunger problem.
2. Introduce FoodBridge and the live site.
3. Sign in as a donor (demo account) and publish a donation, using the AI description generator.
4. Sign in as a verified welfare organization, discover the donation, and request it.
5. Donor approves; organization sees the exact address and pickup code.
6. Organization verifies pickup with the 6-digit code; donation completes.
7. Admin dashboard shows updated KPIs, analytics, and AI insights.

Demo accounts were removed from the login page and suspended in production (owner decision, 2026-12-22). Test accounts exist only in seed/test scripts for development.

## 14. Known Limitations (Honest Status)

- Real email delivery is not configured yet; verification/reset links are shown in development style instead of being emailed.
- Image uploads use Cloudinary when configured, with a local fallback; Cloudinary has not been live-tested.
- Gemini is not live (Google age verification blocks key creation); OpenRouter free models power AI today.
- No "remember me" (backend session is a fixed 7-day cookie).
- Welfare document upload lives in the organization profile, not in registration.
- Donor/welfare "Settings" is the profile surface; there is no separate settings backend for those roles.
- Notifications are in-app with polling; no realtime WebSocket push.
- Rate limiting is in-memory per instance; pickup codes/tokens are stored plaintext server-side (`select:false`), not hashed.
- Volunteer task completion never replaces welfare pickup verification or distribution recording; reconciliation reporting is read-only (no auto-repair).

## 15. Future Roadmap

- Configure a real email provider (verification, reset, notification emails).
- Switch AI primary provider to Gemini once a key is available; keep OpenRouter as fallback.
- Remove demo accounts; add admin-managed account provisioning.
- Realtime notifications (WebSockets/SSE) and push notifications.
- Map-based discovery with approximate-area pins (privacy-preserving).
- Multi-city expansion beyond Karachi with per-city areas and organizations.
- Impact reporting for partners (PDF/CSV), and public transparency page.
