# FOODBRIDGE — Donation Workflow

## Lifecycle

```text
draft → available → requested → accepted → ready_for_pickup → picked_up → completed
                    ↘ cancelled / rejected / expired (terminal)
```

Allowed transitions are defined in `lib/lifecycle.js`
(`DONATION_TRANSITIONS`) and applied with atomic conditional updates
(`findOneAndUpdate` with the expected status), so concurrent actions cannot
produce conflicting or duplicate results. Every step writes timestamps, an
`ActivityLog` entry, and notifications to the affected parties.

## Step by step

1. **Create** — A donor creates a donation (`POST /api/donations`), as a
   draft or published (`available`). Server-side food-safety rules apply:
   preparation time not in the future; pickup window starts in the future,
   lasts ≥ 15 minutes, ends within 7 days and ≥ 30 minutes from now; food
   must still be within its category/storage time limit at window end;
   donor must acknowledge accuracy/safety. The platform never certifies
   food as safe; AI guidance can only raise the deterministic risk level.
2. **Browse** — Public available-food and welfare browse list only live,
   requestable donations (`available`/`requested`, pickup window open,
   `quantityRemaining > 0`) through the shared query in `lib/search.js`
   (tokenised search, category/area normalisation, quantity-remaining-aware
   minimum). Public payloads show approximate pickup area only.
3. **Request** — An admin-approved welfare organization requests a quantity
   (`POST /api/donations/[id]/requests`). One request per organization per
   donation (unique index). First pending request moves the donation to
   `requested`.
4. **Respond** — The donor approves or rejects (`POST /api/requests/[id]/respond`).
   Approving sets `acceptedRequest`/`acceptedOrganization`, reserves the
   quantity, and atomically rejects all other pending requests. Exact
   pickup address/contact are then revealed to the accepted organization.
5. **Ready + pickup** — The donor marks ready
   (`POST /api/requests/[id]/ready`), issuing the one-time pickup code/QR.
   The accepted organization verifies at handover — see
   [PICKUP_WORKFLOW.md](PICKUP_WORKFLOW.md). Donation becomes `picked_up`.
   Optionally, the organization assigns an approved volunteer to collect and
   deliver; that task lifecycle is separate and never replaces verification.
6. **Distribute** — The organization records one or more distribution
   events (partial allowed) — see
   [DISTRIBUTION_WORKFLOW.md](DISTRIBUTION_WORKFLOW.md).
7. **Complete** — `POST /api/requests/[id]/complete` marks request and
   donation `completed`. Recording distribution events alone does not
   complete the donation; the distribution API flags `readyToComplete` when
   nothing remains.

## Expiry, cancellation, moderation

- **Lazy expiry**: `expireStaleDonations()` runs during API/page requests
  (no background scheduler). `available`/`requested` donations past their
  pickup window expire immediately; `accepted`/`ready_for_pickup` get a
  12-hour grace. Open requests and active pickup codes are closed and both
  parties notified. Legacy display-label statuses and missing
  `quantityRemaining` are repaired/backfilled by the same sweep.
- **Cancel**: donor (or admin) can cancel; open requests and active pickup
  codes are closed/revoked.
- **Moderation**: admin can reject/cancel a listing with a note; dependent
  requests/codes are closed automatically.
- **Reconciliation**: admins can run the read-only consistency report
  (`GET /api/admin/reconciliation`) to find orphaned, duplicated or
  mismatched donation/request/pickup records with severities. It never
  repairs anything automatically.

## Honest limits

- A donation is accepted by **one** organization; splitting one listing
  across several accepted organizations is not implemented (requested
  quantity is recorded and checked against the listed quantity).
- Karachi areas only, from a fixed area list; no geocoding or directions.
