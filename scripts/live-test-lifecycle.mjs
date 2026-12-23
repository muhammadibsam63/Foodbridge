// FOODBRIDGE live 4-role lifecycle test. Creates clearly-labelled [TEST]
// records against a running deployment using the demo accounts.
// Usage:
//   ALLOW_LIVE_TEST=1 BASE_URL=https://foodbridge-ten-eta.vercel.app \
//   DEMO_ADMIN_EMAIL=.. DEMO_ADMIN_PASSWORD=.. DEMO_DONOR_EMAIL=.. \
//   DEMO_DONOR_PASSWORD=.. DEMO_WELFARE_EMAIL=.. DEMO_WELFARE_PASSWORD=.. \
//   DEMO_VOLUNTEER_EMAIL=.. DEMO_VOLUNTEER_PASSWORD=.. \
//   node scripts/live-test-lifecycle.mjs
// Credentials come from the environment only — never hardcode them here.

if (process.env.ALLOW_LIVE_TEST !== '1') {
  console.error('Refusing to run: set ALLOW_LIVE_TEST=1 to create [TEST] records on the target deployment.');
  process.exit(1);
}
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const runId = Date.now().toString(36);
let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) { passed += 1; console.log(`PASS ${name}`); }
  else { failed += 1; console.log(`FAIL ${name} ${detail}`); }
}

class Client {
  constructor() { this.cookie = ''; }
  async req(method, path, body) {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) this.cookie = setCookie.split(';')[0];
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, data, text };
  }
  login(email, password) { return this.req('POST', '/api/auth/login', { email, password }); }
}

const minutesFromNow = (m) => new Date(Date.now() + m * 60000).toISOString();

async function main() {
  const admin = new Client(); const donor = new Client();
  const welfare = new Client(); const volunteer = new Client();
  const anon = new Client();

  for (const [client, role, emailEnv, passEnv] of [
    [admin, 'admin', 'DEMO_ADMIN_EMAIL', 'DEMO_ADMIN_PASSWORD'],
    [donor, 'donor', 'DEMO_DONOR_EMAIL', 'DEMO_DONOR_PASSWORD'],
    [welfare, 'welfare', 'DEMO_WELFARE_EMAIL', 'DEMO_WELFARE_PASSWORD'],
    [volunteer, 'volunteer', 'DEMO_VOLUNTEER_EMAIL', 'DEMO_VOLUNTEER_PASSWORD'],
  ]) {
    const res = await client.login(process.env[emailEnv], process.env[passEnv]);
    check(`${role} login`, res.status === 200 && res.data?.user?.role === role, `status ${res.status}`);
  }

  check('unauthenticated admin API rejected', (await anon.req('GET', '/api/admin/summary')).status === 401);
  check('volunteer cannot list all requests', (await volunteer.req('GET', '/api/requests?limit=5')).status === 403);
  check('volunteer cannot list all pickups', (await volunteer.req('GET', '/api/pickups')).status === 403);
  check('donor cannot use admin API', (await donor.req('GET', '/api/admin/summary')).status === 403);

  const create = await donor.req('POST', '/api/donations', {
    title: `[TEST] Audit Biryani ${runId} – 20 Servings`,
    category: 'cooked_meals',
    description: '[TEST] Audit lifecycle donation, freshly cooked and refrigerated in covered trays.',
    quantity: 20, quantityUnit: 'servings',
    preparationAt: minutesFromNow(-30),
    pickupWindowStart: minutesFromNow(30),
    pickupWindowEnd: minutesFromNow(240),
    storageConditions: 'refrigerated', imageUrl: '',
    pickupAddress: '[TEST] private address, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
    specialInstructions: '[TEST] gate 2.',
    safetyAcknowledged: true,
  });
  const donationId = create.data?.donation?._id;
  check('donor creates donation', create.status === 201 && !!donationId, `status ${create.status}`);

  const search = await welfare.req('GET', `/api/donations?q=${encodeURIComponent(`Audit Biryani ${runId}`)}`);
  check('welfare discovers donation by search', (search.data?.donations || []).some((d) => d._id === donationId));

  const request = await welfare.req('POST', `/api/donations/${donationId}/requests`, {
    requestedQuantity: 20, collectionNotes: '[TEST] collection plan.',
    pickupContactName: 'Audit Tester', pickupContactPhone: '03001234567', vehicleType: 'Van / Pickup',
  });
  check('welfare requests donation', [200, 201].includes(request.status), `status ${request.status}`);
  const incoming = await donor.req('GET', '/api/requests?status=pending&limit=50');
  const requestId = (incoming.data?.requests || []).find((r) => r.donation?._id === donationId)?._id;
  check('donor sees request', !!requestId);

  const approve = await donor.req('POST', `/api/requests/${requestId}/respond`, { action: 'approve', note: '[TEST] approved' });
  check('donor accepts request', approve.status === 200, `status ${approve.status}`);

  const adminPickups = await admin.req('GET', '/api/pickups?status=awaiting_ready');
  check('admin sees awaiting-ready pickup', (adminPickups.data?.items || adminPickups.data?.pickups || []).some((i) => i.requestId === requestId));

  const volunteers = await welfare.req('GET', '/api/welfare/volunteers');
  const volunteerId = (volunteers.data?.volunteers || [])[0]?.id;
  check('welfare lists approved volunteers', !!volunteerId);
  const assign = await welfare.req('POST', '/api/welfare/assignments', { requestId, volunteerId, notes: '[TEST] assignment' });
  check('welfare assigns volunteer', [200, 201].includes(assign.status), `status ${assign.status} ${assign.text.slice(0, 120)}`);
  const assignmentId = assign.data?.assignment?._id || assign.data?.assignment?.id;

  for (const status of ['accepted', 'on_the_way', 'arrived']) {
    const res = await volunteer.req('PATCH', '/api/volunteer/tasks', { assignmentId, status });
    check(`volunteer ${status}`, res.status === 200, `status ${res.status}`);
  }
  const earlyCollect = await volunteer.req('PATCH', '/api/volunteer/tasks', { assignmentId, status: 'collected' });
  check('volunteer cannot collect before donor marks ready', earlyCollect.status === 409, `status ${earlyCollect.status}`);

  const ready = await donor.req('POST', `/api/requests/${requestId}/ready`, {});
  check('donor marks ready', ready.status === 200, `status ${ready.status}`);
  const donorPickups = await donor.req('GET', '/api/pickups');
  const pickupItem = (donorPickups.data?.items || donorPickups.data?.pickups || []).find((i) => i.requestId === requestId);
  const code = pickupItem?.code;
  check('donor sees pickup code', typeof code === 'string' && code.length === 6);

  const collected = await volunteer.req('PATCH', '/api/volunteer/tasks', { assignmentId, status: 'collected' });
  check('volunteer collected after ready', collected.status === 200, `status ${collected.status}`);
  const earlyDeliver = await volunteer.req('PATCH', '/api/volunteer/tasks', { assignmentId, status: 'delivered' });
  check('volunteer cannot deliver before OTP verification', earlyDeliver.status === 409, `status ${earlyDeliver.status}`);

  const wrong = await welfare.req('POST', '/api/pickups/verify', { requestId, code: code === '000000' ? '111111' : '000000' });
  check('wrong code rejected', wrong.status === 400, `status ${wrong.status}`);
  const verify = await welfare.req('POST', '/api/pickups/verify', { requestId, code });
  check('correct code verifies', verify.status === 200 && verify.data?.donation?.status === 'picked_up', `status ${verify.status}`);
  const reuse = await welfare.req('POST', '/api/pickups/verify', { requestId, code });
  check('code reuse rejected', reuse.status === 409, `status ${reuse.status}`);

  const delivered = await volunteer.req('PATCH', '/api/volunteer/tasks', { assignmentId, status: 'delivered' });
  check('volunteer delivered after verification', delivered.status === 200, `status ${delivered.status}`);

  const partial = await welfare.req('POST', '/api/welfare/distributions', {
    donationId, quantityDistributed: 18, beneficiaries: 18,
    location: '[TEST] Community kitchen, Lyari', method: 'community_kitchen', notes: '[TEST] partial',
  });
  check('partial distribution recorded', partial.status === 201 && partial.data?.summary?.remainingQuantity === 2, `status ${partial.status}`);
  const over = await welfare.req('POST', '/api/welfare/distributions', {
    donationId, quantityDistributed: 5, beneficiaries: 5,
    location: '[TEST] Community kitchen, Lyari', method: 'community_kitchen',
  });
  check('over-distribution rejected', over.status === 409, `status ${over.status}`);
  const rest = await welfare.req('POST', '/api/welfare/distributions', {
    donationId, quantityDistributed: 2, beneficiaries: 2,
    location: '[TEST] Community kitchen, Lyari', method: 'community_kitchen', notes: '[TEST] remainder',
  });
  check('full distribution completes donation', rest.status === 201 && rest.data?.summary?.completed === true, `status ${rest.status} ${rest.text.slice(0, 160)}`);

  const trace = await admin.req('GET', `/api/admin/donations/${donationId}`);
  check('admin trace complete', trace.status === 200
    && trace.data?.donation?.status === 'completed'
    && (trace.data?.distributions || []).length === 2
    && (trace.data?.timeline || []).length > 5, `status ${trace.status}`);

  const reconciliation = await admin.req('GET', '/api/admin/reconciliation');
  check('reconciliation endpoint responds', reconciliation.status === 200);
  console.log(`Reconciliation healthy: ${reconciliation.data?.healthy}, issues: ${(reconciliation.data?.issues || []).length}`);

  console.log(`\n${passed} passed, ${failed} failed. Donation ${donationId}, request ${requestId}`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => { console.error(error); process.exit(1); });
