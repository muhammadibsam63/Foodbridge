// Deterministic ("basic mode") insight builders + rule-based fraud signals.
//
// These functions only restate numbers that were actually recorded. They are
// the labelled fallback when no AI provider is configured or the provider
// fails, so the platform never presents template text as AI output and never
// invents statistics. Fraud signals are plain rules for HUMAN review only:
// nothing here bans, suspends, or blocks anyone.

const n = (v) => Number(v) || 0;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Same shape as the AI impactInsights() result, built from facts alone.
export function buildDeterministicInsights(facts = {}) {
  const totals = facts.totals || {};
  const ops = facts.operations || {};
  const total = n(totals.totalDonations);
  const byStatus = totals.byStatus || {};
  const sparse = total < 5;

  const headline = sparse
    ? `Platform activity is still limited (${plural(total, 'donation')} recorded), so conclusions would be premature.`
    : `${plural(total, 'donation')} recorded, ${n(byStatus.completed)} completed (${n(totals.completionRate)}% of closed donations).`;

  const monthly = Array.isArray(facts.monthly) ? facts.monthly : [];
  const trends = monthly
    .filter((m) => n(m.donations) > 0)
    .slice(-4)
    .map((m) => `${m.month}: ${plural(n(m.donations), 'donation')}, ${n(m.completed)} completed, ${n(m.expired)} expired.`);
  if (!trends.length) trends.push('No monthly donation activity recorded yet.');

  const categories = (facts.categories || [])
    .slice(0, 4)
    .map((c) => `${c.category}: ${plural(n(c.donations), 'donation')}.`);
  if (!categories.length) categories.push('No category activity recorded yet.');

  const areas = (facts.areas || [])
    .slice(0, 4)
    .map((a) => `${a.area}: ${plural(n(a.donations), 'donation')}, ${n(a.completed)} completed.`);
  if (!areas.length) areas.push('No area activity recorded yet.');

  const bottlenecks = [];
  if (n(ops.pendingRequests) > 0) bottlenecks.push(`${plural(n(ops.pendingRequests), 'request')} waiting for a donor response.`);
  if (n(ops.approvedRequestsNotCompleted) > 0)
    bottlenecks.push(`${plural(n(ops.approvedRequestsNotCompleted), 'approved request')} not yet completed.`);
  if (n(ops.pendingVerifications) > 0)
    bottlenecks.push(`${plural(n(ops.pendingVerifications), 'organization')} waiting for verification.`);
  if (n(ops.overdueAcceptedNotPickedUp) > 0)
    bottlenecks.push(`${plural(n(ops.overdueAcceptedNotPickedUp), 'accepted donation')} past the pickup window and not picked up.`);
  if (n(totals.expiredOrCancelled) > 0)
    bottlenecks.push(`${plural(n(totals.expiredOrCancelled), 'donation')} expired or cancelled.`);
  if (!bottlenecks.length) bottlenecks.push('No operational bottlenecks in the recorded data.');

  const suggestions = [];
  if (n(ops.pendingVerifications) > 0) suggestions.push('Review pending organization verifications so they can start requesting.');
  if (n(ops.pendingRequests) > 0) suggestions.push('Nudge donors with pending requests before pickup windows close.');
  if (n(byStatus.expired) > 0) suggestions.push('Check expired listings for pickup windows that are too short.');
  if (sparse) suggestions.push('Invite more donors and organizations; insights get stronger with recorded activity.');
  if (!suggestions.length) suggestions.push('Keep monitoring completion rate and pending requests.');

  return { headline, trends, categories, areas, bottlenecks, suggestions: suggestions.slice(0, 4) };
}

// Deterministic period report (weekly/monthly) from real aggregates.
// stats shape is produced by /api/ai/report; every line traces to a number.
export function buildPeriodReport(stats = {}) {
  const periodLabel = stats.period === 'monthly' ? 'Monthly' : 'Weekly';
  const cur = stats.current || {};
  const prev = stats.previous || {};
  const delta = (key) => {
    const c = n(cur[key]);
    const p = n(prev[key]);
    if (p === 0) return c === 0 ? 'no change' : `up from 0`;
    const pct = Math.round(((c - p) / p) * 100);
    return pct === 0 ? 'unchanged' : `${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}% vs previous period`;
  };

  const headline =
    `${periodLabel} report: ${plural(n(cur.donations), 'donation')} listed (${delta('donations')}), ` +
    `${n(cur.completed)} completed, ${plural(n(cur.requests), 'request')} made (${delta('requests')}).`;

  const sections = [
    {
      title: 'Donations',
      lines: [
        `Listed: ${n(cur.donations)} (${delta('donations')}); completed: ${n(cur.completed)}; expired: ${n(cur.expired)}; cancelled: ${n(cur.cancelled)}.`,
        ...(cur.quantityByUnit || []).map((q) => `Completed quantity: ${q.total} ${q.unit} across ${plural(n(q.count), 'donation')}.`),
      ],
    },
    {
      title: 'Requests & pickups',
      lines: [
        `Requests: ${n(cur.requests)} (${delta('requests')}); approved/completed: ${n(cur.requestsApprovedOrCompleted)}; still pending: ${n(cur.requestsPending)}.`,
        `Verified pickups: ${n(cur.verifiedPickups)}.`,
      ],
    },
    {
      title: 'Top categories',
      lines: (cur.topCategories || []).length
        ? cur.topCategories.map((c) => `${c.label}: ${plural(n(c.count), 'donation')}.`)
        : ['No donations recorded in this period.'],
    },
    {
      title: 'Top areas',
      lines: (cur.topAreas || []).length
        ? cur.topAreas.map((a) => `${a.area}: ${plural(n(a.donations), 'donation')}, ${n(a.completed)} completed.`)
        : ['No area activity recorded in this period.'],
    },
    {
      title: 'Community',
      lines: [
        `New accounts: ${n(cur.newUsers)}; new organization applications: ${n(cur.newOrganizations)}; organizations awaiting verification: ${n(cur.pendingVerifications)}.`,
      ],
    },
  ];

  const text = [
    `FoodBridge ${periodLabel} Report`,
    stats.range ? `Period: ${stats.range.from} to ${stats.range.to} (Asia/Karachi dates, UTC stored)` : '',
    '',
    headline,
    '',
    ...sections.flatMap((s) => [s.title, ...s.lines.map((l) => `- ${l}`), '']),
    'All figures are recorded platform data. This report makes no food-safety claims.',
  ]
    .filter((line, i, arr) => line !== '' || arr[i - 1] !== '')
    .join('\n')
    .trim();

  return { headline, sections, text };
}

// ---- Fraud / abuse signals (rules only, human review only) -----------------
// Input records are plain objects (lean Mongoose docs). Thresholds are
// conservative: a flag means "worth a human look", never proof of wrongdoing.

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function evaluateFraudSignals({ donations = [], requests = [], users = [], organizations = [], pickups = [] } = {}) {
  const flags = [];
  const add = (flag) =>
    flags.push({
      ...flag,
      action: 'human_review_only',
      note: 'Rule-based signal for admin review. It is not proof of wrongdoing and triggers no automatic action.',
    });

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const orgByUser = new Map(organizations.map((o) => [String(o.user), o]));
  const labelFor = (userId) => {
    const org = orgByUser.get(String(userId));
    if (org) return org.orgName;
    return userById.get(String(userId))?.name || 'Unknown account';
  };

  // 1) Donor with a high share of cancelled/expired listings.
  const byDonor = new Map();
  for (const d of donations) {
    const key = String(d.donor);
    if (!byDonor.has(key)) byDonor.set(key, []);
    byDonor.get(key).push(d);
  }
  for (const [donorId, list] of byDonor) {
    const closed = list.filter((d) => ['completed', 'cancelled', 'expired', 'rejected'].includes(d.status));
    const bad = list.filter((d) => ['cancelled', 'expired'].includes(d.status));
    if (closed.length >= 5 && bad.length / closed.length >= 0.6) {
      add({
        type: 'donor_high_cancellation',
        severity: bad.length / closed.length >= 0.8 ? 'high' : 'medium',
        subjectType: 'user',
        subjectId: donorId,
        subjectLabel: labelFor(donorId),
        evidence: `${bad.length} of ${closed.length} closed donations were cancelled or expired.`,
      });
    }
    // 2) Quantity far above the donor's own typical listing.
    const quantities = list.map((d) => n(d.quantity)).filter((q) => q > 0);
    const med = median(quantities);
    if (quantities.length >= 4 && med > 0) {
      const outlier = list.find((d) => n(d.quantity) >= med * 10 && n(d.quantity) >= 500);
      if (outlier) {
        add({
          type: 'donor_quantity_outlier',
          severity: 'medium',
          subjectType: 'donation',
          subjectId: String(outlier._id),
          subjectLabel: outlier.title || 'Donation',
          evidence: `Quantity ${outlier.quantity} ${outlier.quantityUnit || ''} is at least 10x this donor's typical listing (median ${med}).`,
        });
      }
    }
    // 3) Duplicate titles in a short window (possible re-posting/spam).
    const byTitle = new Map();
    for (const d of list) {
      const key = String(d.title || '').trim().toLowerCase();
      if (!key) continue;
      if (!byTitle.has(key)) byTitle.set(key, []);
      byTitle.get(key).push(d);
    }
    for (const [title, dupes] of byTitle) {
      if (dupes.length < 3) continue;
      const times = dupes.map((d) => new Date(d.createdAt).getTime()).filter(Number.isFinite).sort((a, b) => a - b);
      const within48h = times.some((t, i) => times[i + 2] != null && times[i + 2] - t <= 48 * 3600000);
      if (within48h) {
        add({
          type: 'donor_duplicate_listings',
          severity: 'low',
          subjectType: 'user',
          subjectId: donorId,
          subjectLabel: labelFor(donorId),
          evidence: `Posted "${title}" at least 3 times within 48 hours.`,
        });
      }
    }
    // 4) Brand-new account immediately listing a very large quantity.
    const donor = userById.get(donorId);
    if (donor?.createdAt) {
      const accountAgeMs = Date.now() - new Date(donor.createdAt).getTime();
      const huge = list.find((d) => n(d.quantity) >= 1000);
      if (accountAgeMs < 24 * 3600000 && huge) {
        add({
          type: 'new_account_large_listing',
          severity: 'medium',
          subjectType: 'user',
          subjectId: donorId,
          subjectLabel: labelFor(donorId),
          evidence: `Account under 24 hours old listed ${huge.quantity} ${huge.quantityUnit || ''} ("${huge.title}").`,
        });
      }
    }
  }

  // 5) Organization behaviour: many cancelled requests, or requesting far
  //    beyond its declared daily capacity, or claiming to distribute more
  //    than it requested.
  const byOrg = new Map();
  for (const r of requests) {
    const key = String(r.organization);
    if (!byOrg.has(key)) byOrg.set(key, []);
    byOrg.get(key).push(r);
  }
  for (const [orgUserId, list] of byOrg) {
    const cancelled = list.filter((r) => r.status === 'cancelled');
    if (list.length >= 6 && cancelled.length / list.length >= 0.5) {
      add({
        type: 'org_high_request_cancellation',
        severity: 'medium',
        subjectType: 'user',
        subjectId: orgUserId,
        subjectLabel: labelFor(orgUserId),
        evidence: `${cancelled.length} of ${list.length} requests were cancelled by the organization.`,
      });
    }
    const org = orgByUser.get(orgUserId);
    if (org && n(org.capacityPerDay) > 0) {
      const over = list.filter((r) => n(r.requestedQuantity) > n(org.capacityPerDay) * 3);
      if (over.length >= 2) {
        add({
          type: 'org_requests_over_capacity',
          severity: 'medium',
          subjectType: 'user',
          subjectId: orgUserId,
          subjectLabel: labelFor(orgUserId),
          evidence: `${over.length} requests exceed 3x the declared daily capacity (${org.capacityPerDay}).`,
        });
      }
    }
    const overDistributed = list.filter(
      (r) => r.distributedCount != null && n(r.distributedCount) > n(r.requestedQuantity) * 1.5 && n(r.requestedQuantity) > 0
    );
    if (overDistributed.length) {
      add({
        type: 'org_distribution_exceeds_request',
        severity: 'low',
        subjectType: 'user',
        subjectId: orgUserId,
        subjectLabel: labelFor(orgUserId),
        evidence: `${overDistributed.length} completed request(s) report distributing over 1.5x the requested quantity; check units/records.`,
      });
    }
  }

  // 6) Pickup verifications repeatedly expiring/revoked for one organization.
  const badPickupsByOrg = new Map();
  for (const p of pickups) {
    if (!['expired', 'revoked'].includes(p.status)) continue;
    const key = String(p.organization);
    badPickupsByOrg.set(key, (badPickupsByOrg.get(key) || 0) + 1);
  }
  for (const [orgUserId, count] of badPickupsByOrg) {
    if (count >= 3) {
      add({
        type: 'org_repeated_failed_pickups',
        severity: 'medium',
        subjectType: 'user',
        subjectId: orgUserId,
        subjectLabel: labelFor(orgUserId),
        evidence: `${count} pickup verifications expired or were revoked without completion.`,
      });
    }
  }

  const severityRank = { high: 0, medium: 1, low: 2 };
  flags.sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || a.type.localeCompare(b.type));
  return flags;
}

export function summarizeFraudFlags(flags = []) {
  const bySeverity = { high: 0, medium: 0, low: 0 };
  const byType = {};
  for (const f of flags) {
    if (bySeverity[f.severity] != null) bySeverity[f.severity] += 1;
    byType[f.type] = (byType[f.type] || 0) + 1;
  }
  return { total: flags.length, bySeverity, byType };
}
