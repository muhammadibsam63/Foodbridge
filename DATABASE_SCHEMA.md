# FOODBRIDGE — Database Schema

MongoDB via Mongoose (`models/`). All schemas use `timestamps` unless noted.
Relationships are ObjectId references; `organization` fields reference the
welfare **User** id (not the `WelfareOrganization` document id) throughout.

## Collections

| Model | Purpose | Key fields / references |
| --- | --- | --- |
| `User` | Account for all four roles | `name`, unique `email` (or username), `passwordHash` (`select:false`), `role` (`donor`/`welfare`/`volunteer`/`admin`), `status` (`active`/`suspended`), suspension fields, `emailVerified` + hashed verification token/expiry (`select:false`), `passwordChangedAt`, `lastLoginAt` |
| `DonorProfile` | Donor details, one per user (unique `user`) | → `User`, `donorType`, `phone`, `address`, `area`, `city`, `lat`/`lng`, `bio` |
| `WelfareOrganization` | Organization profile + verification, one per user | → `User`, `orgName`, `regNumber`, `contactPerson`, `phone`, `website`, `description`, `address`, `area`, `capacityPerDay`, `foodTypes[]`, `vehicleType`, `documents[]` (`name`/`url`), `verificationStatus` (`pending`/`approved`/`rejected`), review fields |
| `VolunteerProfile` | Volunteer profile, one per user | → `User`, `phone`, `area`, `city`, `address`, `vehicleType`, `availability`, `skills[]`, `bio`, `status` (`pending`/`approved`/`rejected`/`suspended`), `reviewNote`, `reviewedBy` → `User`, `reviewedAt`, `submittedAt` |
| `Donation` | A food listing | → `User` (`donor`), `title`, `category`, `description` (+`descriptionAiGenerated`), `quantity`, `quantityUnit`, `quantityRemaining`, `preparationAt`, `pickupWindowStart/End`, `storageConditions`, `imageUrl`, `pickupAddress` (private), `pickupArea` (public), GeoJSON `location` (2dsphere), `specialInstructions`, `safetyAcknowledged`, `status`, `acceptedRequest` → `DonationRequest`, `acceptedOrganization` → `User`, lifecycle timestamps, `moderationNote` |
| `DonationRequest` | Organization's request for a donation | → `Donation`, → `User` (`donor`), → `User` (`organization`), `organizationName`, `requestedQuantity`, `collectionNotes`, pickup contact name/phone, `vehicleType`, `status` (`pending`/`approved`/`rejected`/`cancelled`/`completed`/`expired`), `donorResponseNote`, ready/picked-up/completed timestamps, legacy `distributionNotes`/`distributedCount` |
| `PickupVerification` | One-time pickup code/QR per donation | → `Donation` (unique), → `DonationRequest` (unique), → `User` (`donor`, `organization`), `code` and `token` (`select:false`; stored server-side only, never returned to admins/public), `status` (`active`/`used`/`expired`/`revoked`), `issuedAt`, `expiresAt`, `usedAt`, `verifiedBy`, `method` (`code`/`qr`) |
| `VolunteerAssignment` | Volunteer tasked to collect + deliver an accepted request | → `DonationRequest`, → `Donation`, → `User` (`donor`, `organization`, `volunteer`, `assignedBy`), `status` (`assigned`/`accepted`/`on_the_way`/`arrived`/`collected`/`delivered`/`cancelled`), `notes`, `history[]` (`status`, `at`, `by`, `byRole`, `note`), per-stage timestamps, cancellation fields |
| `Distribution` | One distribution event (partial events allowed) | → `Donation`, → `DonationRequest`, → `User` (`organization`, `recordedBy`), `quantityDistributed`, `quantityUnit`, `beneficiaries`, `location`, `area`, `method` (`community_kitchen`/`distribution_point`/`door_to_door`/`shelter_delivery`/`partner_organization`/`other`), `notes`, `evidenceUrl`, `distributedAt` |
| `Review` | Participant review of a picked-up/completed donation | → `Donation`, → `DonationRequest`, → `User` (`reviewer`, `reviewee`), `reviewerRole` (`donor`/`welfare`/`volunteer`), `rating` 1–5, `comment` |
| `Notification` | In-app notification | → `User`, `type`, `title`, `message`, `link`, `read`, `readAt` |
| `Conversation` / `Message` | AI chat history | `Conversation`: → `User`, `title`, `lastMessageAt`. `Message`: → `Conversation`, `role` (`user`/`assistant`), `content` |
| `ActivityLog` | Audit trail | → `User` (`actor`, nullable), `actorName`, `actorRole` (`donor`/`welfare`/`volunteer`/`admin`/`system`), `action`, `entityType`, `entityId`, `description`, `meta`, `ip`, `userAgent` |
| `PasswordResetToken` | Password reset | → `User`, unique hashed `tokenHash`, `expiresAt`, `usedAt` |
| `ContactMessage` | Public contact form | `name`, `email`, `subject`, `message`, `status` (`new`/`read`) |
| `Setting` | Admin-managed key/value settings | unique `key`, mixed `value` |

## Notable indexes / constraints

- `User.email` unique; `DonorProfile.user`, `WelfareOrganization.user`,
  `VolunteerProfile.user` unique (one profile per account).
- `DonationRequest` unique `{ donation, organization }` — one request per
  organization per donation.
- `PickupVerification.donation` and `.request` unique — one verification
  record per donation/request; regeneration replaces code/token in place.
- `VolunteerAssignment` unique partial index on `request` where
  `status != cancelled` — at most one live assignment per request;
  re-assignment is possible after cancellation.
- `Review` unique `{ donation, reviewer }` — one review per person per donation.
- `Distribution` indexes `{ organization, createdAt }` and
  `{ donation, organization, createdAt }` for history and remaining-quantity sums.
- Received/distributed/remaining are **computed**, not stored:
  received = accepted request `requestedQuantity`; distributed = sum of
  `Distribution.quantityDistributed` for that donation+organization
  (`lib/volunteer.js` `distributionSummary`).
- Volunteer rewards/achievements are computed from `delivered` assignments,
  never stored as counters.

## Honest limits

- Pickup `code`/`token` are stored **plaintext server-side** (`select:false`,
  only loaded explicitly for verification/donor display). They are not hashed.
- No background scheduler: expiry/backfill runs lazily during requests
  (`lib/lifecycle.js` `expireStaleDonations`).

## 2.0 schema changes

- `Donation`: `statusHistory[]` (from/to/at/actor/actorRole/note),
  `disputedAt`, `disputeReason`, safety fields `allergens[]` (enum),
  `packaging` (enum), `preparedAt`, `handlingInstructions`,
  `qualityNotes`, `safetyAcknowledged` (required true).
- `PickupVerification`: `codeHash`/`tokenHash` (HMAC, select:false),
  `codeCipher`/`tokenCipher` (encrypted display copy), `attempts`,
  `lockedUntil`; legacy plaintext `code`/`token` dual-verified and
  migrated on touch.
- `Notification`: `category`, `dedupeKey`, expiry for reminders.
- `User`: `notificationPreferences` map (account always delivered).
- `Report` (new): reporter, targetType/targetId, category, description,
  status (open/reviewing/resolved/dismissed), resolutionNote, reviewedBy.
- `Setting`: `platform_config` document (maintenanceMode,
  registrationsOpen, announcement, maxDonationQuantity,
  pickupCodeMaxAttempts, expiryReminderHours).
- `ActivityLog`: `ai.*` actions with feature/success/latency meta for
  usage reporting; prompts and replies are never stored.
