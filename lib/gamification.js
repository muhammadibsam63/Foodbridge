// Gamification scoring from real, verified activity only (completed
// donations, completed requests/distributions, delivered volunteer tasks).
// Pure functions so routes and unit tests share identical rules.
//
// Points (documented, deliberately simple):
//   donor:     50 per completed donation + 1 per 10 estimated meals
//   welfare:   50 per completed request + 1 per 10 beneficiaries served
//   volunteer: 10 per delivered assignment (matches lib/volunteer rewards)

export const BADGE_TIERS = [
  { key: 'first_step', label: 'First Step', threshold: 1 },
  { key: 'rising_star', label: 'Rising Star', threshold: 5 },
  { key: 'food_hero', label: 'Food Hero', threshold: 10 },
  { key: 'community_champion', label: 'Community Champion', threshold: 25 },
  { key: 'legend', label: 'FoodBridge Legend', threshold: 50 },
];

export function badgesFor(completedCount) {
  const count = Math.max(0, Number(completedCount) || 0);
  return BADGE_TIERS.map((tier) => ({
    ...tier,
    earned: count >= tier.threshold,
    progress: Math.min(count, tier.threshold),
  }));
}

export function levelFor(completedCount) {
  const earned = badgesFor(completedCount).filter((b) => b.earned);
  return earned.length ? earned[earned.length - 1].label : 'Newcomer';
}

export function pointsFor(role, stats = {}) {
  const completed = Math.max(0, Number(stats.completed) || 0);
  if (role === 'donor') return completed * 50 + Math.floor((Number(stats.mealsEstimate) || 0) / 10);
  if (role === 'welfare') return completed * 50 + Math.floor((Number(stats.beneficiaries) || 0) / 10);
  if (role === 'volunteer') return completed * 10;
  return 0;
}

export function summarize(role, stats = {}) {
  const completed = Math.max(0, Number(stats.completed) || 0);
  const badges = badgesFor(completed);
  const next = badges.find((b) => !b.earned) || null;
  return {
    role,
    completed,
    points: pointsFor(role, stats),
    level: levelFor(completed),
    badges,
    nextBadge: next ? { ...next, remaining: next.threshold - completed } : null,
  };
}
