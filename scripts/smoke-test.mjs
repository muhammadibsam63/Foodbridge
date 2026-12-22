// FOODBRIDGE — HTTP smoke test for the core workflows.
// Run against a running server: npm run start (or npm run dev), then: node scripts/smoke-test.mjs
// It creates a few test records (a donor, donations, a request) and changes seeded state.
// Run "npm run seed" afterwards to restore the clean sample data set.

const BASE = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

let passed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

class Client {
  constructor(label) {
    this.label = label;
    this.cookie = '';
  }

  async req(method, path, body, { origin = BASE, redirect = 'follow', headers: extra = {} } = {}) {
    const headers = { ...extra };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.cookie) headers.Cookie = this.cookie;
    if (method !== 'GET') headers.Origin = origin;
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect,
    });
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    const setCookies = raw.length ? raw : res.headers.get('set-cookie') ? [res.headers.get('set-cookie')] : [];
    for (const c of setCookies) {
      const pair = c.split(';')[0];
      const [name, value] = pair.split('=');
      if (name === 'fb_session') this.cookie = value ? `fb_session=${value}` : '';
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { status: res.status, data, text, headers: res.headers };
  }
}

const anon = new Client('anon');
const admin = new Client('admin');
const donor = new Client('donor');
const welfare = new Client('welfare');
const pendingOrg = new Client('pendingOrg');
const newDonor = new Client('newDonor');

const minutesFromNow = (m) => new Date(Date.now() + m * 60000).toISOString();

async function main() {
  /* ---------------------------- Health and public pages ---------------------------- */
  const health = await anon.req('GET', '/api/health');
  check('GET /api/health returns 200', health.status === 200, `status ${health.status}`);

  const publicPages = ['/', '/about', '/available-food', '/impact', '/contact', '/login', '/register', '/register/donor', '/register/welfare', '/forgot-password', '/reset-password', '/verify-email', '/does-not-exist'];
  for (const page of publicPages) {
    const r = await anon.req('GET', page);
    const expected = page === '/does-not-exist' ? 404 : 200;
    check(`GET ${page} returns ${expected}`, r.status === expected, `status ${r.status}`);
  }

  /* --------------------------- Public listings and privacy --------------------------- */
  const publicList = await anon.req('GET', '/api/donations?limit=50');
  const donations = publicList.data?.donations || [];
  check('GET /api/donations returns live donations', publicList.status === 200 && donations.length > 0, `status ${publicList.status}, count ${donations.length}`);
  check('Public donation shape hides exact address and coordinates', donations.every((d) => !('pickupAddress' in d) && !('lat' in d) && !('lng' in d)));
  check('Public listings only show open statuses', donations.every((d) => ['available', 'requested'].includes(d.status)));

  const listingHtml = (await anon.req('GET', '/available-food')).text;
  check('Public listing page does not leak sample private addresses', !listingHtml.includes('Sample address:'));

  const liveOne = donations[0];
  if (liveOne) {
    const detailHtml = (await anon.req('GET', `/available-food/${liveOne._id}`)).text;
    check('Public detail page loads without leaking the exact address', detailHtml.length > 500 && !detailHtml.includes('Sample address:'));
    const detailApi = await anon.req('GET', `/api/donations/${liveOne._id}`);
    check('Public donation detail API hides the exact address', detailApi.status === 200 && detailApi.data?.donation && !('pickupAddress' in detailApi.data.donation));
  }

  /* ------------------------------ Auth and access control ------------------------------ */
  check('Anonymous protected API is rejected', (await anon.req('GET', '/api/donor/summary')).status === 401);
  const anonAdminPage = await anon.req('GET', '/admin', undefined, { redirect: 'manual' });
  check('Anonymous /admin redirects to login', [307, 302, 303].includes(anonAdminPage.status), `status ${anonAdminPage.status}`);

  const csrf = await anon.req('POST', '/api/auth/login', { email: 'muhammadibsam321@gmail.com', password: 'ibsam321' }, { origin: 'http://evil.example' });
  check('Cross-origin POST is blocked (CSRF)', csrf.status === 403, `status ${csrf.status}`);

  const badFormat = await anon.req('POST', '/api/auth/login', { email: 'not-an-email', password: 'x' });
  check('Login validation rejects a bad email', badFormat.status === 422, `status ${badFormat.status}`);
  check('Validation error returns field messages', !!badFormat.data?.fields?.email);

  const badPassword = await anon.req('POST', '/api/auth/login', { email: 'donor@gmail.com', password: 'WrongPassword1' });
  check('Wrong password returns 401 with a generic message', badPassword.status === 401 && /Incorrect email or password/.test(badPassword.data?.error || ''));

  const adminLogin = await admin.req('POST', '/api/auth/login', { email: 'muhammadibsam321@gmail.com', password: 'ibsam321' });
  check('Admin login works', adminLogin.status === 200 && adminLogin.data?.user?.role === 'admin' && adminLogin.data?.redirectTo === '/admin');
  const donorLogin = await donor.req('POST', '/api/auth/login', { email: 'donor@gmail.com', password: 'donor321' });
  check('Donor login works', donorLogin.status === 200 && donorLogin.data?.user?.role === 'donor');
  const welfareLogin = await welfare.req('POST', '/api/auth/login', { email: 'welfareorganization@gmail.com', password: 'welfareorganization321' });
  check('Approved welfare login works', welfareLogin.status === 200 && welfareLogin.data?.user?.role === 'welfare');
  const pendingLogin = await pendingOrg.req('POST', '/api/auth/login', { email: 'org3@foodbridge.pk', password: 'Welfare@1234' });
  check('Pending welfare login works', pendingLogin.status === 200);

  const me = await donor.req('GET', '/api/auth/me');
  check('Session cookie keeps the donor signed in', me.status === 200 && me.data?.user?.email === 'donor@gmail.com');

  check('Donor cannot call admin API (server-side RBAC)', (await donor.req('GET', '/api/admin/summary')).status === 403);
  check('Welfare cannot call admin API', (await welfare.req('GET', '/api/admin/summary')).status === 403);
  check('Donor cannot call welfare API', (await donor.req('GET', '/api/welfare/summary')).status === 403);
  const donorOnWelfare = await donor.req('GET', '/welfare', undefined, { redirect: 'manual' });
  check('Donor visiting /welfare is redirected to the donor portal', [307, 302, 303].includes(donorOnWelfare.status) && (donorOnWelfare.headers.get('location') || '').includes('/donor'), `status ${donorOnWelfare.status}`);
  const adminOnDonor = await admin.req('GET', '/donor', undefined, { redirect: 'manual' });
  check('Admin visiting /donor is redirected to the admin portal', [307, 302, 303].includes(adminOnDonor.status) && (adminOnDonor.headers.get('location') || '').includes('/admin'), `status ${adminOnDonor.status}`);

  /* -------------------------------- Registration -------------------------------- */
  const smokeEmail = `smoke.donor.${Date.now()}@example.com`;
  const registerBody = {
    name: 'Smoke Test Donor',
    email: smokeEmail,
    password: 'SmokeTest123',
    donorType: 'Household',
    phone: '03001234567',
    area: 'Gulshan-e-Iqbal',
    address: '',
    agree: true,
    role: 'admin',
    accountType: 'admin',
  };
  const register = await newDonor.req('POST', '/api/auth/register', registerBody);
  check('Donor registration works', [200, 201].includes(register.status), `status ${register.status} ${register.text.slice(0, 160)}`);
  check('Registration never grants the admin role', register.data?.user?.role === 'donor', `role ${register.data?.user?.role}`);
  const newMe = await newDonor.req('GET', '/api/auth/me');
  check('New donor is signed in after registration', newMe.status === 200 && newMe.data?.user?.role === 'donor');

  const badRegister = await anon.req('POST', '/api/auth/register', { ...registerBody, email: `bad.${Date.now()}@example.com`, password: 'short', agree: false });
  check('Registration validation rejects weak passwords', badRegister.status === 422 && !!badRegister.data?.fields?.password, `status ${badRegister.status}`);

  /* ------------------------------ Donation validation ------------------------------ */
  const invalidQty = await newDonor.req('POST', '/api/donations', {
    title: 'Smoke Test Invalid Quantity',
    category: 'cooked_meals',
    description: 'A smoke test donation with an invalid negative quantity.',
    quantity: -5,
    quantityUnit: 'servings',
    preparationAt: minutesFromNow(-30),
    pickupWindowStart: minutesFromNow(30),
    pickupWindowEnd: minutesFromNow(180),
    storageConditions: 'refrigerated',
    pickupAddress: 'Smoke test private address 123, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
    safetyAcknowledged: true,
  });
  check('Invalid quantity is rejected with a field error', invalidQty.status === 422 && !!invalidQty.data?.fields?.quantity, `status ${invalidQty.status}`);

  const unsafeTiming = await newDonor.req('POST', '/api/donations', {
    title: 'Smoke Test Unsafe Timing',
    category: 'cooked_meals',
    description: 'Cooked food kept at room temperature for far too long.',
    quantity: 10,
    quantityUnit: 'servings',
    preparationAt: minutesFromNow(-60),
    pickupWindowStart: minutesFromNow(60),
    pickupWindowEnd: minutesFromNow(480),
    storageConditions: 'ambient',
    pickupAddress: 'Smoke test private address 123, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
    safetyAcknowledged: true,
  });
  check('Unsafe timing is rejected by the safety rules', unsafeTiming.status === 422 && !!(unsafeTiming.data?.fields?.preparationAt || unsafeTiming.data?.fields?.pickupWindowEnd), `status ${unsafeTiming.status}`);

  const noAck = await newDonor.req('POST', '/api/donations', {
    title: 'Smoke Test No Acknowledgement',
    category: 'bakery',
    description: 'A listing that skips the food safety acknowledgement.',
    quantity: 5,
    quantityUnit: 'kg',
    preparationAt: minutesFromNow(-30),
    pickupWindowStart: minutesFromNow(30),
    pickupWindowEnd: minutesFromNow(180),
    storageConditions: 'ambient',
    pickupAddress: 'Smoke test private address 123, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
  });
  check('Missing safety acknowledgement is rejected', noAck.status === 422 && !!noAck.data?.fields?.safetyAcknowledged, `status ${noAck.status}`);

  /* --------------------------------- Donation flow --------------------------------- */
  const createDonation = await newDonor.req('POST', '/api/donations', {
    title: 'Smoke Test Biryani – 20 Servings',
    category: 'cooked_meals',
    description: 'Smoke test donation: freshly cooked biryani packed in covered trays and kept refrigerated.',
    quantity: 20,
    quantityUnit: 'servings',
    preparationAt: minutesFromNow(-30),
    pickupWindowStart: minutesFromNow(30),
    pickupWindowEnd: minutesFromNow(180),
    storageConditions: 'refrigerated',
    imageUrl: '',
    pickupAddress: 'Smoke test private address 123, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
    specialInstructions: 'Smoke test: ring the bell at gate 2.',
    safetyAcknowledged: true,
  });
  const donationId = createDonation.data?.donation?._id;
  check('Donor can publish a donation', createDonation.status === 201 && createDonation.data?.donation?.status === 'available' && !!donationId, `status ${createDonation.status} ${createDonation.text.slice(0, 160)}`);
  check('Published donation response hides the pickup address', createDonation.data?.donation && !('pickupAddress' in createDonation.data.donation));

  const requestBody = {
    requestedQuantity: 10,
    collectionNotes: 'Smoke test collection plan.',
    pickupContactName: 'Fatima Siddiqui',
    pickupContactPhone: '03001234567',
    vehicleType: 'Van / Pickup',
  };

  const pendingOrgAttempt = await pendingOrg.req('POST', `/api/donations/${donationId}/requests`, requestBody);
  check('Unverified organization cannot request food', pendingOrgAttempt.status === 403, `status ${pendingOrgAttempt.status}`);
  const donorAttempt = await newDonor.req('POST', `/api/donations/${donationId}/requests`, requestBody);
  check('Donor cannot request their own donation', donorAttempt.status === 403, `status ${donorAttempt.status}`);

  const request = await welfare.req('POST', `/api/donations/${donationId}/requests`, requestBody);
  check('Approved organization can request an available donation', [200, 201].includes(request.status), `status ${request.status} ${request.text.slice(0, 160)}`);
  const duplicate = await welfare.req('POST', `/api/donations/${donationId}/requests`, requestBody);
  check('Duplicate request for the same donation is rejected', duplicate.status === 409, `status ${duplicate.status}`);

  const incoming = await newDonor.req('GET', '/api/requests?status=pending&limit=50');
  const reqRow = (incoming.data?.requests || []).find((r) => r.donation?._id === donationId);
  const requestId = reqRow?._id;
  check('Donor sees the incoming pending request', !!requestId, `status ${incoming.status}`);
  check('Pending request hides the pickup contact phone from the donor', reqRow && reqRow.pickupContactPhone === undefined);

  const approve = await newDonor.req('POST', `/api/requests/${requestId}/respond`, { action: 'approve', note: 'Smoke test approval' });
  check('Donor can approve a request', approve.status === 200, `status ${approve.status} ${approve.text.slice(0, 160)}`);
  const approveAgain = await newDonor.req('POST', `/api/requests/${requestId}/respond`, { action: 'approve', note: 'again' });
  check('An already answered request cannot be answered again', approveAgain.status === 409, `status ${approveAgain.status}`);

  const welfareRequest = await welfare.req('GET', `/api/requests/${requestId}`);
  check('Accepted request reveals the pickup address to the organization', welfareRequest.status === 200 && (welfareRequest.data?.request?.donation?.pickupAddress || welfareRequest.data?.donation?.pickupAddress || '').includes('Smoke test private address'), JSON.stringify(welfareRequest.data?.request?.donation?.pickupAddress || welfareRequest.data?.donation?.pickupAddress));

  const anonAfterAccept = await anon.req('GET', `/api/donations/${donationId}`);
  check('Accepted (in-progress) donation is no longer shown publicly', anonAfterAccept.status === 404 || !anonAfterAccept.data?.donation, `status ${anonAfterAccept.status}`);
  const anonListAfter = await anon.req('GET', '/api/donations?limit=100');
  check('Public list no longer contains the accepted donation', !(anonListAfter.data?.donations || []).some((d) => d._id === donationId));

  const verifyBeforeReady = await welfare.req('POST', '/api/pickups/verify', { requestId, code: '123456' });
  check('Pickup cannot be verified before the donor marks it ready', verifyBeforeReady.status === 409, `status ${verifyBeforeReady.status}`);

  const ready = await newDonor.req('POST', `/api/requests/${requestId}/ready`, {});
  check('Donor can mark the accepted donation ready for pickup', ready.status === 200, `status ${ready.status} ${ready.text.slice(0, 160)}`);

  const donorPickups = await newDonor.req('GET', '/api/pickups');
  const pickupItem = (donorPickups.data?.pickups || []).find((p) => p.requestId === requestId);
  const pickupCode = pickupItem?.code;
  check('Donor sees the one-time 6-digit pickup code', /^\d{6}$/.test(String(pickupCode || '')), `code ${pickupCode}`);
  check('Donor pickup item includes a QR payload', typeof pickupItem?.qrPayload === 'string' && pickupItem.qrPayload.includes('/welfare/verify?token='));

  const welfarePickups = await welfare.req('GET', '/api/pickups');
  const welfareItem = (welfarePickups.data?.pickups || []).find((p) => p.requestId === requestId);
  check('Organization pickup view never exposes the pickup code', welfareItem && welfareItem.code === undefined && welfareItem.token === undefined);

  const wrongCode = await welfare.req('POST', '/api/pickups/verify', { requestId, code: pickupCode === '000000' ? '111111' : '000000' });
  check('Wrong pickup code is rejected', wrongCode.status === 400, `status ${wrongCode.status}`);
  const otherOrgCode = await pendingOrg.req('POST', '/api/pickups/verify', { requestId, code: pickupCode });
  check('Unverified organization cannot verify pickups', otherOrgCode.status === 403, `status ${otherOrgCode.status}`);

  const verify = await welfare.req('POST', '/api/pickups/verify', { requestId, code: pickupCode });
  check('Correct pickup code verifies the pickup', verify.status === 200 && verify.data?.success === true && verify.data?.donation?.status === 'picked_up', `status ${verify.status} ${verify.text.slice(0, 160)}`);
  const verifyAgain = await welfare.req('POST', '/api/pickups/verify', { requestId, code: pickupCode });
  check('A used pickup code cannot be verified twice', verifyAgain.status === 409, `status ${verifyAgain.status}`);

  const complete = await welfare.req('POST', `/api/requests/${requestId}/complete`, { distributionNotes: 'Smoke test distribution to 20 people.', distributedCount: 20 });
  check('Organization can record distribution and complete the donation', complete.status === 200, `status ${complete.status} ${complete.text.slice(0, 160)}`);
  const completeAgain = await welfare.req('POST', `/api/requests/${requestId}/complete`, { distributionNotes: 'again' });
  check('A completed request cannot be completed twice', completeAgain.status === 409, `status ${completeAgain.status}`);

  const afterComplete = await newDonor.req('GET', `/api/donations/${donationId}`);
  check('Donation status is completed after distribution is recorded', afterComplete.data?.donation?.status === 'completed', `status ${afterComplete.data?.donation?.status}`);

  /* ------------------------------- Admin actions ------------------------------- */
  const summary = await admin.req('GET', '/api/admin/summary');
  check('Admin summary returns platform statistics', summary.status === 200 && typeof summary.data?.stats?.donors === 'number' && Array.isArray(summary.data?.monthly));

  const analytics = await admin.req('GET', '/api/admin/analytics');
  check('Admin analytics returns live aggregates', analytics.status === 200 && Array.isArray(analytics.data?.monthly) && Array.isArray(analytics.data?.areas));
  const badRange = await admin.req('GET', '/api/admin/analytics?from=2026-12-31&to=2026-01-01');
  check('Analytics rejects a reversed date range', badRange.status === 422, `status ${badRange.status}`);

  const report = await admin.req('GET', '/api/admin/reports?type=donations');
  check('Admin CSV report export works', report.status === 200 && (report.headers.get('content-type') || '').includes('text/csv') && report.text.startsWith('Donation ID,'), `status ${report.status}`);
  check('CSV report has a download filename', (report.headers.get('content-disposition') || '').includes('attachment'));

  const settingsGet = await admin.req('GET', '/api/admin/settings');
  check('Admin can read settings', settingsGet.status === 200 && !!settingsGet.data?.settings?.contactEmail);
  const settingsPatch = await admin.req('PATCH', '/api/admin/settings', { ...settingsGet.data.settings, announcement: 'Smoke test announcement' });
  check('Admin can save settings', settingsPatch.status === 200 && settingsPatch.data?.settings?.announcement === 'Smoke test announcement', `status ${settingsPatch.status}`);
  await admin.req('PATCH', '/api/admin/settings', { ...settingsGet.data.settings, announcement: '' });

  const activity = await admin.req('GET', '/api/admin/activity?limit=5');
  check('Activity log is recorded and readable', activity.status === 200 && (activity.data?.logs || []).length > 0);

  const adminDonations = await admin.req('GET', '/api/admin/donations?q=Smoke%20Test%20Biryani');
  check('Admin donation list includes the completed smoke donation', adminDonations.status === 200 && (adminDonations.data?.donations || []).some((d) => d._id === donationId));

  // Admin moderation: create a second listing, then reject it.
  const second = await newDonor.req('POST', '/api/donations', {
    title: 'Smoke Test Moderation Listing',
    category: 'bakery',
    description: 'Smoke test listing created so an admin can reject it during testing.',
    quantity: 6,
    quantityUnit: 'kg',
    preparationAt: minutesFromNow(-20),
    pickupWindowStart: minutesFromNow(30),
    pickupWindowEnd: minutesFromNow(300),
    storageConditions: 'ambient',
    pickupAddress: 'Smoke test private address 123, Gulshan-e-Iqbal',
    pickupArea: 'Gulshan-e-Iqbal',
    safetyAcknowledged: true,
  });
  const secondId = second.data?.donation?._id;
  const moderate = await admin.req('POST', `/api/admin/donations/${secondId}/moderate`, { action: 'reject', note: 'Smoke test moderation rejection.' });
  check('Admin can reject a problematic listing', moderate.status === 200 && moderate.data?.donation?.status === 'rejected', `status ${moderate.status} ${moderate.text.slice(0, 160)}`);
  const noNote = await admin.req('POST', `/api/admin/donations/${secondId}/moderate`, { action: 'cancel', note: '' });
  check('Moderation requires a note', noNote.status === 422, `status ${noNote.status}`);

  // Admin verification: approve the pending seeded organization, then check its access.
  const pendingList = await admin.req('GET', '/api/admin/organizations?status=pending');
  const pendingOrgRow = (pendingList.data?.organizations || [])[0];
  if (pendingOrgRow) {
    const review = await admin.req('POST', `/api/admin/organizations/${pendingOrgRow._id}/review`, { action: 'approve', note: 'Smoke test approval.' });
    check('Admin can approve a pending organization', review.status === 200 && review.data?.organization?.verificationStatus === 'approved', `status ${review.status}`);
    const reviewAgain = await admin.req('POST', `/api/admin/organizations/${pendingOrgRow._id}/review`, { action: 'approve', note: '' });
    check('An already reviewed organization cannot be reviewed again', reviewAgain.status === 409, `status ${reviewAgain.status}`);
    const pendingSummary = await pendingOrg.req('GET', '/api/welfare/summary');
    check('Approved organization now sees approved status', pendingSummary.status === 200 && pendingSummary.data?.organization?.verificationStatus === 'approved');
  } else {
    check('Pending organization available for review', false, 'no pending organization found');
  }

  // Admin suspend / reactivate the smoke test donor.
  const users = await admin.req('GET', `/api/admin/users?role=donor&q=${encodeURIComponent('Smoke Test Donor')}`);
  const smokeUser = (users.data?.users || []).find((u) => u.email === smokeEmail);
  if (smokeUser) {
    const noReason = await admin.req('POST', `/api/admin/users/${smokeUser._id}/suspend`, { action: 'suspend', reason: '' });
    check('Suspension requires a reason', noReason.status === 422, `status ${noReason.status}`);
    const suspend = await admin.req('POST', `/api/admin/users/${smokeUser._id}/suspend`, { action: 'suspend', reason: 'Smoke test suspension reason.' });
    check('Admin can suspend a donor account', suspend.status === 200 && suspend.data?.user?.status === 'suspended', `status ${suspend.status}`);
    check('Suspended donor session is no longer accepted', (await newDonor.req('GET', '/api/donor/summary')).status === 401);
    const suspendedLogin = await anon.req('POST', '/api/auth/login', { email: smokeEmail, password: 'SmokeTest123' });
    check('Suspended donor cannot sign in', suspendedLogin.status === 403, `status ${suspendedLogin.status}`);
    const activate = await admin.req('POST', `/api/admin/users/${smokeUser._id}/suspend`, { action: 'activate' });
    check('Admin can reactivate the donor account', activate.status === 200 && activate.data?.user?.status === 'active', `status ${activate.status}`);
  } else {
    check('Smoke test donor appears in admin user list', false, 'user not found');
  }

  /* ------------------------------ Welfare features ------------------------------ */
  const welfareSummary = await welfare.req('GET', '/api/welfare/summary');
  check('Welfare summary returns organization statistics', welfareSummary.status === 200 && typeof welfareSummary.data?.stats?.totalRequests === 'number' && welfareSummary.data?.organization?.verificationStatus === 'approved');
  const recommendations = await welfare.req('GET', '/api/welfare/recommendations');
  check('Welfare recommendations are ranked from live donations', recommendations.status === 200 && Array.isArray(recommendations.data?.recommendations) && recommendations.data.recommendations.every((r) => typeof r.score === 'number' && Array.isArray(r.reasons)), `status ${recommendations.status}`);
  const donorSummary = await donor.req('GET', '/api/donor/summary');
  check('Donor summary returns donor statistics', donorSummary.status === 200 && typeof donorSummary.data?.stats?.totalDonations === 'number');
  const badges = await donor.req('GET', '/api/dashboard/badges');
  check('Dashboard badges endpoint works', badges.status === 200 && typeof badges.data?.badges?.notifications === 'number');

  const donorActive = await donor.req('GET', '/api/donor/donations?view=active');
  check('Donor donation list (active) works', donorActive.status === 200 && Array.isArray(donorActive.data?.donations), `status ${donorActive.status}`);
  const donorHistoryList = await donor.req('GET', '/api/donor/donations?view=history');
  check('Donor donation list (history) works', donorHistoryList.status === 200 && Array.isArray(donorHistoryList.data?.donations), `status ${donorHistoryList.status}`);
  const donorProfileGet = await donor.req('GET', '/api/donor/profile');
  check('Donor profile endpoint works', donorProfileGet.status === 200 && !!donorProfileGet.data?.profile, `status ${donorProfileGet.status}`);
  const notifications = await donor.req('GET', '/api/notifications?limit=5');
  check('Notifications list works', notifications.status === 200 && Array.isArray(notifications.data?.notifications) && typeof notifications.data?.unreadCount === 'number', `status ${notifications.status}`);
  const welfareProfileGet = await welfare.req('GET', '/api/welfare/profile');
  check('Welfare profile endpoint works', welfareProfileGet.status === 200 && welfareProfileGet.data?.organization?.verificationStatus === 'approved', `status ${welfareProfileGet.status}`);
  const adminOrgs = await admin.req('GET', '/api/admin/organizations');
  check('Admin organizations list works', adminOrgs.status === 200 && Array.isArray(adminOrgs.data?.organizations), `status ${adminOrgs.status}`);
  const adminPickups = await admin.req('GET', '/api/pickups');
  check('Admin pickup monitor works', adminPickups.status === 200 && Array.isArray(adminPickups.data?.pickups), `status ${adminPickups.status}`);
  const adminRequests = await admin.req('GET', '/api/requests?limit=5');
  check('Admin request monitor works', adminRequests.status === 200 && Array.isArray(adminRequests.data?.requests), `status ${adminRequests.status}`);
  const adminDonors = await admin.req('GET', '/api/admin/users?role=donor');
  check('Admin donor list works', adminDonors.status === 200 && Array.isArray(adminDonors.data?.users) && adminDonors.data.users.every((u) => u.role === 'donor'), `status ${adminDonors.status}`);
  for (const type of ['organizations', 'requests', 'users']) {
    const csv = await admin.req('GET', `/api/admin/reports?type=${type}`);
    check(`CSV export works for ${type}`, csv.status === 200 && (csv.headers.get('content-type') || '').includes('text/csv') && csv.text.length > 20, `status ${csv.status}`);
  }
  const ownAvailable = (donorActive.data?.donations || []).find((d) => d.status === 'available');
  if (ownAvailable) {
    const matches = await donor.req('GET', `/api/donations/${ownAvailable._id}/matches`);
    check('Smart donation matching returns ranked organizations', matches.status === 200 && Array.isArray(matches.data?.matches) && matches.data.matches.length > 0 && matches.data.matches.every((m) => typeof m.score === 'number'), `status ${matches.status}`);
  } else {
    check('Donor has an available donation for matching test', false, 'none found');
  }

  /* ---------------------------------- AI features ---------------------------------- */
  const chatGet = await donor.req('GET', '/api/ai/chat');
  check('AI chat history endpoint works', chatGet.status === 200 && chatGet.data?.configured === false, `status ${chatGet.status}`);
  const chatPost = await donor.req('POST', '/api/ai/chat', { message: 'How do I donate food?' });
  check('AI chat reports AI_NOT_CONFIGURED honestly when no key is set', chatPost.status === 503 && chatPost.data?.code === 'AI_NOT_CONFIGURED', `status ${chatPost.status} ${chatPost.text.slice(0, 120)}`);
  const describe = await donor.req('POST', '/api/ai/describe', { title: 'Biryani tray', category: 'cooked_meals', quantity: 20, quantityUnit: 'servings', storageConditions: 'refrigerated' });
  check('AI description generator reports AI_NOT_CONFIGURED when no key is set', describe.status === 503 && describe.data?.code === 'AI_NOT_CONFIGURED', `status ${describe.status}`);
  const safety = await donor.req('POST', '/api/ai/safety', {
    title: 'Smoke safety check',
    category: 'cooked_meals',
    storageConditions: 'ambient',
    preparationAt: minutesFromNow(-60),
    pickupWindowStart: minutesFromNow(60),
    pickupWindowEnd: minutesFromNow(600),
    quantity: 20,
    quantityUnit: 'servings',
    specialInstructions: '',
  });
  check('Food safety guidance falls back to deterministic rules without AI', safety.status === 200 && safety.data?.aiUsed === false && safety.data?.level === 'high_risk' && Array.isArray(safety.data?.flags) && safety.data.flags.length > 0 && /does not certify/.test(safety.data?.disclaimer || ''), `status ${safety.status} ${safety.text.slice(0, 140)}`);
  check('Food safety guidance never certifies food as safe', safety.data && !/\bis safe\b/i.test(safety.data.summary || ''));
  const insightsGet = await admin.req('GET', '/api/ai/insights');
  check('AI insights returns verified database facts', insightsGet.status === 200 && typeof insightsGet.data?.facts?.totals?.totalDonations === 'number' && insightsGet.data?.aiConfigured === false);
  const insightsPost = await admin.req('POST', '/api/ai/insights', {});
  check('AI insights generation reports AI_NOT_CONFIGURED without a key', insightsPost.status === 503 && insightsPost.data?.code === 'AI_NOT_CONFIGURED', `status ${insightsPost.status}`);

  /* --------------------------- QR token pickup verification --------------------------- */
  const donorPickupsForQr = await donor.req('GET', '/api/pickups');
  const qrItem = (donorPickupsForQr.data?.pickups || []).find((p) => p.status === 'active' && p.token && p.organization?.orgName === 'Al-Noor Community Kitchen');
  if (qrItem) {
    const qrVerify = await welfare.req('POST', '/api/pickups/verify', { token: qrItem.token });
    check('QR token verifies the seeded ready pickup', qrVerify.status === 200 && qrVerify.data?.method === 'qr' && qrVerify.data?.donation?.status === 'picked_up', `status ${qrVerify.status} ${qrVerify.text.slice(0, 140)}`);
    const qrAgain = await welfare.req('POST', '/api/pickups/verify', { token: qrItem.token });
    check('A used QR token cannot be verified twice', qrAgain.status === 409, `status ${qrAgain.status}`);
  } else {
    check('Seeded ready pickup with QR token is available', false, 'no active pickup for the donor/org pair');
  }

  /* ----------------------------- Dashboard page renders ----------------------------- */
  const donorPages = ['/donor', '/donor/donations/new', '/donor/donations', '/donor/requests', '/donor/pickups', '/donor/history', '/donor/profile', '/donor/notifications'];
  for (const page of donorPages) {
    const r = await donor.req('GET', page);
    check(`Donor page ${page} renders`, r.status === 200, `status ${r.status}`);
  }
  const seededAvailable = (donorActive.data?.donations || []).find((d) => d.status === 'available');
  const seededDraft = (donorActive.data?.donations || []).find((d) => d.status === 'draft');
  if (seededAvailable) {
    const r = await donor.req('GET', `/donor/donations/${seededAvailable._id}`);
    check('Donor donation detail page renders', r.status === 200, `status ${r.status}`);
  }
  if (seededDraft) {
    const r = await donor.req('GET', `/donor/donations/${seededDraft._id}/edit`);
    check('Donor donation edit page renders for a draft', r.status === 200, `status ${r.status}`);
  }

  const liveForBrowse = (donations || [])[0]?._id;
  const welfarePages = ['/welfare', '/welfare/browse', ...(liveForBrowse ? [`/welfare/browse/${liveForBrowse}`] : []), '/welfare/requests', '/welfare/accepted', '/welfare/pickups', '/welfare/verify', '/welfare/distribution', '/welfare/profile', '/welfare/notifications'];
  for (const page of welfarePages) {
    const r = await welfare.req('GET', page);
    check(`Welfare page ${page} renders`, r.status === 200, `status ${r.status}`);
  }

  const adminPages = ['/admin', '/admin/donors', '/admin/organizations', '/admin/verifications', '/admin/donations', '/admin/requests', '/admin/pickups', '/admin/reports', '/admin/analytics', '/admin/ai-insights', '/admin/notifications', '/admin/activity', '/admin/settings'];
  for (const page of adminPages) {
    const r = await admin.req('GET', page);
    check(`Admin page ${page} renders`, r.status === 200, `status ${r.status}`);
  }

  /* --------------------------------- Contact + logout --------------------------------- */
  const contact = await anon.req('POST', '/api/contact', { name: 'Smoke Tester', email: 'smoke.tester@example.com', subject: 'Smoke test message', message: 'This is a smoke test message sent to the contact form.' });
  check('Contact form submission works', [200, 201].includes(contact.status), `status ${contact.status} ${contact.text.slice(0, 140)}`);

  const logout = await donor.req('POST', '/api/auth/logout');
  check('Logout works', logout.status === 200);
  check('Session is rejected after logout', (await donor.req('GET', '/api/donor/summary')).status === 401);

  /* ------------------------------------ Result ------------------------------------ */
  console.log('\n----------------------------------------');
  console.log(`Passed: ${passed}   Failed: ${failures.length}`);
  if (failures.length) {
    console.log('\nFailures:');
    failures.forEach((f) => console.log(`  - ${f}`));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('Smoke test crashed:', error);
  process.exitCode = 1;
});
