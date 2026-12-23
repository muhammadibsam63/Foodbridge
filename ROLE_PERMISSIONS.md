# FOODBRIDGE — Role Permissions

Four roles exist: `donor`, `welfare`, `volunteer`, `admin`
(`lib/constants.js` `ROLES`/`ROLE_HOME`/`ROLE_LABEL`). Nobody can
self-register as admin. Roles and ownership are always checked server-side
(`lib/api.js` `requireUser`, `lib/permissions.js`, portal layouts,
`middleware.js` cookie gate); the browser is never trusted for authorization.
Suspended accounts cannot sign in or act.

| Capability | Donor | Welfare org | Volunteer | Admin |
| --- | :---: | :---: | :---: | :---: |
| Browse public site / available food (approximate area only) | ✅ | ✅ | ✅ | ✅ |
| Create/edit/cancel own donations | ✅ | — | — | Moderate (reject/cancel) |
| Request a donation | — | ✅ approved orgs only | — | — |
| Approve/reject requests on own donations | ✅ | — | — | — |
| Mark ready, issue/regenerate pickup code + QR | ✅ own | — | — | View (never sees codes) |
| Verify pickup with one-time code/QR | — | ✅ accepted org only | — | — |
| Assign a volunteer to an accepted request | — | ✅ own requests, approved volunteers | — | — |
| Advance own volunteer task statuses | — | — | ✅ own tasks | — |
| Record distribution events | — | ✅ own picked-up donations | — | View all |
| Complete a donation (legacy completion step) | — | ✅ own | — | — |
| Review a picked-up/completed donation | ✅ participant | ✅ participant | ✅ delivered it | — |
| Verify/reject welfare organizations | — | — | — | ✅ |
| Approve/reject/suspend volunteers | — | — | — | ✅ |
| Suspend/reactivate users | — | — | — | ✅ |
| Distributions list, reconciliation report | — | Own only | — | ✅ all |
| Analytics, reports/CSV, activity log, settings | — | — | — | ✅ |
| Notifications, profile, password change | ✅ | ✅ | ✅ | ✅ |

## Role-specific rules

- **Welfare**: must be admin-`approved` before requesting donations. Pending
  or rejected organizations can browse and update/resubmit their profile.
  Exact pickup address and donor contact are revealed only after their
  request is accepted. Pickup verification additionally requires the pickup
  record's organization to match the signed-in organization.
- **Volunteer**: registration creates a `pending` profile; only admin
  approval makes the volunteer visible/assignable to welfare organizations.
  Suspending a volunteer also suspends their login; approving reactivates
  it; rejecting keeps the login so they can see the decision. Volunteers see
  pickup address/contacts only inside a live assignment — cancelled or
  delivered tasks hide them, and the welfare volunteer list exposes no
  phone/email. A volunteer marking `collected`/`delivered` never bypasses
  the organization's pickup-code verification or distribution recording.
- **Donor**: only own donations/requests are visible or mutable. Approving
  one request atomically rejects the other pending requests.
- **Admin**: full moderation/monitoring, but pickup codes/tokens are never
  returned to admins, and the reconciliation report is read-only (it reports
  inconsistencies; it never repairs them).
- **Demo accounts**: admin/donor/welfare/volunteer demo accounts are
  env-synced from `DEMO_*_EMAIL`/`DEMO_*_PASSWORD` variables when set
  (`lib/demoAdmin.js`); there are no credential fallbacks in source and no
  passwords in documentation.
