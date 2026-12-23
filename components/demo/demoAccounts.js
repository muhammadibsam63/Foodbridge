// Demo-environment accounts — presentation data only.
// These exist ONLY in the isolated demo database (foodbridge_demo) and are
// created by the demo seed. They are not production accounts and must never
// be created in the production database. The shared password is demo-only;
// override it per deployment with NEXT_PUBLIC_DEMO_PASSWORD (and the matching
// server-side seed password) if the demo link is shared publicly.

export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD || 'demo1234';

export const DEMO_ROLE_ACCOUNTS = [
  {
    role: 'admin',
    title: 'Admin',
    email: 'admin@demo.foodbridge.pk',
    description: 'Full command center, verification and demo controls',
    home: '/admin',
  },
  {
    role: 'donor',
    title: 'Donor',
    email: 'donor@demo.foodbridge.pk',
    description: 'Lists surplus food and accepts a welfare request',
    home: '/donor',
  },
  {
    role: 'welfare',
    title: 'Welfare Organization',
    email: 'welfare@demo.foodbridge.pk',
    description: 'Requests food, verifies pickup and records distribution',
    home: '/welfare',
  },
  {
    role: 'volunteer',
    title: 'Volunteer',
    email: 'volunteer@demo.foodbridge.pk',
    description: 'Collects the food and delivers it to the organization',
    home: '/volunteer',
  },
];
