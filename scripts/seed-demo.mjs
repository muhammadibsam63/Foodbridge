// FOODBRIDGE — isolated demo data seeder.
//
// Seeds the fictional presentation dataset (lib/demoDataset.js) into a
// DEDICATED demo database only. It refuses to run unless:
//   DEMO_MODE=true
//   DEMO_MONGODB_URI is set and its database name contains "demo"
//     (e.g. mongodb+srv://.../foodbridge_demo)
// Production MONGODB_URI is never read or used by this script.
//
// Usage:
//   DEMO_MODE=true DEMO_MONGODB_URI=mongodb://127.0.0.1:27017/foodbridge_demo \
//     node scripts/seed-demo.mjs [--reset]
//
//   (no flag)  Idempotent upsert/refresh of the demo dataset.
//   --reset    Delete demo-tagged records first, then seed fresh.
//   DEMO_SEED_PASSWORD  Optional shared demo-account password override.
//                       Must match NEXT_PUBLIC_DEMO_PASSWORD if the demo
//                       login cards should keep working.

import mongoose from 'mongoose';
import { connectDB } from '../lib/mongodb.js';
import { assertDemoSeedAllowed, seedDemoData } from '../lib/demoSeed.js';

async function main() {
  const reset = process.argv.includes('--reset');

  // Guard first, before any connection attempt: a misconfigured run must
  // fail without touching any database.
  let database;
  try {
    database = assertDemoSeedAllowed();
  } catch (error) {
    console.error(`\nRefusing to seed demo data: ${error.message}\n`);
    process.exit(1);
  }

  console.log(`\nFOODBRIDGE demo seeder (${reset ? 'reset + seed' : 'seed/refresh'})`);
  console.log(`Target demo database: ${database}`);
  console.log('----------------------------------------');

  await connectDB(); // DEMO_MODE=true -> DEMO_MONGODB_URI only (lib/demoMode.js)
  try {
    const result = await seedDemoData({ reset });
    console.log('Demo dataset seeded. Record counts (demo-tagged):');
    for (const [key, count] of Object.entries(result.counts)) {
      console.log(`  ${key.padEnd(18)} ${count}`);
    }
    console.log('\nPrimary demo accounts (shared demo-only password):');
    for (const account of result.accounts) {
      console.log(`  ${account.role.padEnd(10)} ${account.email}`);
    }
    console.log(`Password source: ${result.passwordSource}`);
    console.log('All other demo accounts use the same password; emails are @demo.foodbridge.pk.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error('Demo seed failed:', error.message);
  process.exit(1);
});
