// Demand prediction from recorded platform history.
//
// This is deliberately deterministic statistics, not a black box: for each
// area + category we look at weekly request/donation counts, fit a simple
// trend (least-squares slope + exponentially weighted recent average), and
// project the next period. Every output is labelled an ESTIMATE with the
// sample size and a confidence level derived from how much history exists.
// Sparse history produces low confidence and says so — it never invents
// demand where nothing was recorded. An AI model may optionally narrate
// these numbers (services/aiService.js), but it never changes them.

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

export function linearTrend(values = []) {
  const ys = values.map((v) => Number(v) || 0);
  const n = ys.length;
  if (!n) return { slope: 0, intercept: 0, mean: 0 };
  const meanX = (n - 1) / 2;
  const meanY = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  const slope = den ? num / den : 0;
  return { slope, intercept: meanY - slope * meanX, mean: meanY };
}

export function ewma(values = [], alpha = 0.45) {
  if (!values.length) return 0;
  return values.reduce(
    (acc, v, i) => (i === 0 ? Number(v) || 0 : alpha * (Number(v) || 0) + (1 - alpha) * acc),
    0
  );
}

// Forecast the next `horizon` periods from a chronological weekly series.
// Returns estimate + trend direction + confidence; estimate is floored at 0.
export function forecastSeries(values = [], { horizon = 1 } = {}) {
  const ys = values.map((v) => Math.max(0, Number(v) || 0));
  const total = ys.reduce((s, v) => s + v, 0);
  const activePeriods = ys.filter((v) => v > 0).length;
  const { slope, intercept, mean } = linearTrend(ys);
  const recentLevel = ewma(ys);
  const nextIndex = ys.length - 1 + Math.max(1, horizon);
  const trendProjection = intercept + slope * nextIndex;
  // Blend trend projection with the recent level so one spike week cannot
  // dominate; with very little history lean almost entirely on the average.
  const trendWeight = ys.length >= 6 ? 0.55 : ys.length >= 4 ? 0.35 : 0.15;
  const estimate = Math.max(0, trendWeight * trendProjection + (1 - trendWeight) * recentLevel);

  const slopeRatio = mean > 0 ? slope / mean : 0;
  const direction = total === 0 ? 'no_data' : slopeRatio > 0.12 ? 'rising' : slopeRatio < -0.12 ? 'falling' : 'steady';
  const confidence =
    total === 0 ? 'none' : activePeriods >= 6 && total >= 20 ? 'medium' : activePeriods >= 3 && total >= 8 ? 'low' : 'very_low';

  return {
    estimate: round1(estimate),
    weeklyAverage: round1(mean),
    recentLevel: round1(recentLevel),
    slopePerWeek: round1(slope),
    direction,
    confidence,
    sampleSize: total,
    periodsObserved: ys.length,
    activePeriods,
  };
}

// rows: [{ area, category, periodStart (ISO/date), requests, requestedQuantity,
//          donations, donatedQuantity }] — one row per area+category+week,
// as produced by the /api/ai/demand aggregation. Missing weeks inside the
// observed window are treated as zero (that is what "no activity" means),
// using `periodStarts` (chronological list of every week in the window).
export function computeDemandForecast(rows = [], { periodStarts = [], horizonWeeks = 1, limit = 40 } = {}) {
  const periods = periodStarts.map((p) => new Date(p).toISOString().slice(0, 10));
  const groups = new Map();

  for (const row of rows) {
    const area = row?.area || 'Unknown area';
    const category = row?.category || 'other';
    const key = `${area}||${category}`;
    if (!groups.has(key)) {
      groups.set(key, {
        area,
        category,
        requestsByPeriod: new Map(),
        donationsByPeriod: new Map(),
        requestedQuantity: 0,
        donatedQuantity: 0,
      });
    }
    const g = groups.get(key);
    const periodKey = new Date(row.periodStart).toISOString().slice(0, 10);
    g.requestsByPeriod.set(periodKey, (g.requestsByPeriod.get(periodKey) || 0) + (Number(row.requests) || 0));
    g.donationsByPeriod.set(periodKey, (g.donationsByPeriod.get(periodKey) || 0) + (Number(row.donations) || 0));
    g.requestedQuantity += Number(row.requestedQuantity) || 0;
    g.donatedQuantity += Number(row.donatedQuantity) || 0;
  }

  const estimates = [...groups.values()].map((g) => {
    const requestSeries = periods.map((p) => g.requestsByPeriod.get(p) || 0);
    const donationSeries = periods.map((p) => g.donationsByPeriod.get(p) || 0);
    const demand = forecastSeries(requestSeries, { horizon: horizonWeeks });
    const supply = forecastSeries(donationSeries, { horizon: horizonWeeks });
    const gap = round1(demand.estimate - supply.estimate);
    return {
      area: g.area,
      category: g.category,
      isEstimate: true,
      horizonWeeks,
      expectedRequests: demand.estimate,
      expectedDonations: supply.estimate,
      expectedGap: gap,
      demandDirection: demand.direction,
      supplyDirection: supply.direction,
      confidence: demand.confidence === 'none' && supply.confidence !== 'none' ? supply.confidence : demand.confidence,
      history: {
        weeksObserved: periods.length,
        totalRequests: demand.sampleSize,
        totalDonations: supply.sampleSize,
        requestedQuantity: round1(g.requestedQuantity),
        donatedQuantity: round1(g.donatedQuantity),
        avgRequestsPerWeek: demand.weeklyAverage,
        avgDonationsPerWeek: supply.weeklyAverage,
      },
      note:
        demand.sampleSize === 0
          ? 'No requests recorded for this area and category in the window; the estimate reflects recorded donations only.'
          : gap > 0
            ? 'Estimated requests exceed estimated donations for the next period (estimate, based on recorded history).'
            : 'Estimated donations cover estimated requests for the next period (estimate, based on recorded history).',
    };
  });

  estimates.sort((a, b) => b.expectedGap - a.expectedGap || b.expectedRequests - a.expectedRequests);
  return estimates.slice(0, limit);
}

export function demandMethodNote(weeks) {
  return (
    `Estimate from ${weeks} week(s) of recorded requests and donations per area + category: ` +
    'least-squares trend blended with an exponentially weighted recent average. ' +
    'It is a planning estimate, not a guarantee; confidence rises with recorded history.'
  );
}
