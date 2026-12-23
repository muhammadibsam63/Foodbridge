# FOODBRIDGE — Pickup Workflow

Pickup verification proves the accepted welfare organization physically
received the food from the donor. It is deliberately separate from the
volunteer task lifecycle: a volunteer marking `collected`/`delivered` never
bypasses this verification.

## Issuing the code

1. The donor approves a request (donation `accepted`).
2. The donor marks the donation ready (`POST /api/requests/[id]/ready`).
   The server creates/updates the single `PickupVerification` record for
   the donation with a 6-digit `code`, a QR `token`, `status: active`, and
   an expiry. Marking ready again while active regenerates code/token in
   place, so the old code/QR stops working. A used or revoked record cannot
   be re-issued.
3. The donor sees the code and QR on Pickup Status. Admins never see
   codes/tokens; public payloads never contain them.

## Verifying at handover

`POST /api/pickups/verify` — welfare role only, rate-limited per
organization (limited attempts make guessing a 6-digit code impractical).

- By code: `{ requestId, code }`. By QR link: `{ token }`.
- The pickup record's organization must match the signed-in organization —
  a code belonging to another organization is rejected (403), as are wrong
  codes (400).
- Reused (`used`), `revoked`, and expired codes are rejected (409) with a
  clear message; an expired-but-still-`active` record is marked `expired`.
- Verification is a **single-use atomic claim**: one conditional update
  flips `active → used` (with `usedAt`, `verifiedBy`, `method`) only if the
  record is still active, unexpired, and the code/token matches. Concurrent
  or repeat attempts cannot both succeed.
- The donation then moves `ready_for_pickup → picked_up` atomically. If the
  donation is no longer in a pickable state, the claim is rolled back to
  `active` only when the donation is still `accepted`/`ready_for_pickup`;
  on terminal donations the code is revoked instead of resurrected.
- Both parties are notified and an activity-log entry is written. The
  organization can then record distributions; the donor sees the pickup as
  verified.

## Volunteer collection (optional, parallel)

An organization may assign an approved volunteer
(`POST /api/welfare/assignments`) who advances
`assigned → accepted → on_the_way → arrived → collected → delivered`.
Contact details/address are visible to the volunteer only while the task is
live. The organization still verifies the pickup code itself and records
distribution itself.

## Honest limits

- Pickup `code`/`token` are stored **plaintext server-side**
  (`select:false` in the schema, loaded explicitly only for donor display
  and verification). They are not hashed at rest; database access would
  expose live codes until expiry/use.
- Rate limiting is **in-memory** (per Node process); a multi-instance
  deployment needs a shared store.
- Expiry of stale codes/donations is lazy (runs during requests), not a
  background job.
