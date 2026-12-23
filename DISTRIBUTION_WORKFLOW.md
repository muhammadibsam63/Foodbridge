# FOODBRIDGE — Distribution Workflow

After pickup verification, the receiving welfare organization records how
the food was handed out. A donation may be distributed in several **partial
events**; each event is a `Distribution` record.

## Recording an event

`POST /api/welfare/distributions` (welfare role, rate-limited):

```json
{
  "donationId": "<id>",
  "quantityDistributed": 40,
  "beneficiaries": 85,
  "location": "Community kitchen, Lyari",
  "method": "community_kitchen",
  "area": "Lyari",
  "notes": "optional",
  "evidenceUrl": "optional https or /uploads/ URL",
  "distributedAt": "optional, not in the future"
}
```

`method` is one of `community_kitchen`, `distribution_point`,
`door_to_door`, `shelter_delivery`, `partner_organization`, `other`
(default `distribution_point`). `beneficiaries` must be a whole number ≥ 1;
`quantityDistributed` must be > 0.

Server checks, in order:

1. The donation exists, its accepted request belongs to the signed-in
   organization, and `acceptedOrganization` matches — otherwise 404
   (ownership is never leaked).
2. Donation status is `picked_up` or `completed` — distribution before
   verified pickup is rejected (409).
3. `quantityDistributed` does not exceed the remaining quantity —
   over-distribution is rejected (409) with the current summary.

On success the event is stored with the donation's unit, the donor is
notified, an activity-log entry is written, and the response returns the
event plus a summary: `receivedQuantity` (accepted request quantity),
`distributedQuantity` (sum of all events), `remainingQuantity`,
`totalBeneficiaries`, `events`, and `readyToComplete` (true when nothing
remains and the donation is still `picked_up`).

## Completion

Recording events does **not** complete the donation. When the full quantity
is distributed, the organization completes it via the existing
`POST /api/requests/[id]/complete` step, which marks request and donation
`completed` (legacy `distributionNotes`/`distributedCount` on the request
are still supported there).

## Viewing history

- Welfare: `GET /api/welfare/distributions` (own events + totals) or
  `?donationId=` for one donation's events + summary. The welfare
  Distribution page shows ready-to-record pickups, distribution records
  (partial badges, remaining quantity), and completed history.
- Admin: `GET /api/admin/distributions?q=&page=&limit=` lists every event
  with donation title, organization name, received/remaining quantities and
  `isPartial`, plus summary totals (events, distributed quantity with a
  per-unit breakdown, beneficiaries, organizations) over the filtered set.
  The admin Distributions page filters partial vs fully distributed.

## Honest limits

- Remaining quantity is computed from recorded events; there is no
  partial-quantity re-listing of undistributed food back to browse.
- `evidenceUrl` is stored as a validated URL string; there is no dedicated
  evidence-upload/verification pipeline.
- Distributed totals summed across different units (servings vs kg) are
  only meaningful per unit — the admin API therefore also returns
  `distributedByUnit`.
