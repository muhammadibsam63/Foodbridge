// Deterministic food safety guardrails. These rules are the source of truth for
// what the platform will list. AI guidance is educational only and never overrides these rules.

export const MIN_PICKUP_WINDOW_MINUTES = 30;
export const MAX_PICKUP_WINDOW_DAYS = 7;
export const MAX_AGE_HOURS = {
  hot_holding: 4,
  refrigerated: 48,
  frozen: 24 * 30,
  ambient_cooked_meals: 6,
  ambient_dairy: 4,
  ambient_fruits: 72,
  ambient_fresh_produce: 72,
  ambient_bakery: 72,
  ambient_packaged_groceries: 24 * 90,
  ambient_dry_rations: 24 * 90,
  ambient_beverages: 72,
  ambient_other: 24,
};

export function maxAgeHours(category, storage) {
  if (storage === 'hot_holding') return MAX_AGE_HOURS.hot_holding;
  if (storage === 'refrigerated') return category === 'dairy' ? 24 : MAX_AGE_HOURS.refrigerated;
  if (storage === 'frozen') return category === 'cooked_meals' ? 24 * 14 : MAX_AGE_HOURS.frozen;
  return MAX_AGE_HOURS[`ambient_${category}`] ?? MAX_AGE_HOURS.ambient_other;
}

function storagePhrase(storage) {
  return (
    {
      hot_holding: 'hot holding',
      refrigerated: 'refrigeration',
      frozen: 'freezing',
      ambient: 'room temperature storage',
    }[storage] || 'the selected storage'
  );
}

// Returns { errors: { field: message }, warnings: [message] } for the timing fields.
export function checkDonationTiming({ category, storageConditions, preparationAt, pickupWindowStart, pickupWindowEnd }, now = new Date()) {
  const errors = {};
  const warnings = [];
  const prep = new Date(preparationAt);
  const start = new Date(pickupWindowStart);
  const end = new Date(pickupWindowEnd);

  if (Number.isNaN(prep.getTime())) errors.preparationAt = 'Enter a valid preparation date and time.';
  if (Number.isNaN(start.getTime())) errors.pickupWindowStart = 'Enter a valid pickup start time.';
  if (Number.isNaN(end.getTime())) errors.pickupWindowEnd = 'Enter a valid pickup end time.';
  if (Object.keys(errors).length) return { errors, warnings };

  const nowMs = now.getTime();

  if (prep.getTime() > nowMs + 15 * 60 * 1000) {
    errors.preparationAt = 'Preparation time cannot be in the future.';
  }

  if (start.getTime() < nowMs - 10 * 60 * 1000) {
    errors.pickupWindowStart = 'The pickup window cannot start in the past.';
  }

  if (end.getTime() <= start.getTime()) {
    errors.pickupWindowEnd = 'Pickup must end after it starts.';
  } else {
    if (end.getTime() < nowMs + MIN_PICKUP_WINDOW_MINUTES * 60 * 1000) {
      errors.pickupWindowEnd = `Pickup must stay open for at least ${MIN_PICKUP_WINDOW_MINUTES} minutes from now.`;
    }
    if (end.getTime() > nowMs + MAX_PICKUP_WINDOW_DAYS * 86400 * 1000) {
      errors.pickupWindowEnd = `Pickup must end within ${MAX_PICKUP_WINDOW_DAYS} days.`;
    }
    if (start.getTime() > end.getTime() - 15 * 60 * 1000) {
      errors.pickupWindowEnd = 'The pickup window must be at least 15 minutes long.';
    }
  }

  if (!errors.preparationAt && !errors.pickupWindowEnd) {
    const limit = maxAgeHours(category, storageConditions);
    const ageAtWindowEndHours = (end.getTime() - prep.getTime()) / 3600000;
    if (prep.getTime() > end.getTime()) {
      errors.preparationAt = 'Preparation time must be before the pickup window ends.';
    } else if (ageAtWindowEndHours > limit) {
      const hours = limit >= 48 ? `${Math.round(limit / 24)} days` : `${limit} hours`;
      const field = end.getTime() < nowMs + 60 * 60 * 1000 ? 'pickupWindowEnd' : 'preparationAt';
      errors[field] =
        `At the end of this pickup window the food would be older than ${hours}, the limit for ${storagePhrase(
          storageConditions
        )}. Shorten the window, update the preparation time, or choose a different storage condition.`;
    }
  }

  if (category === 'cooked_meals' && (storageConditions === 'ambient' || storageConditions === 'hot_holding')) {
    warnings.push('Cooked meals kept at room temperature or hot holding should be collected quickly. Keep them covered and check temperature at handover.');
  }
  if (category === 'dairy' && storageConditions === 'ambient') {
    warnings.push('Dairy left at room temperature spoils fast. Refrigeration is strongly recommended.');
  }
  if (storageConditions === 'frozen') {
    warnings.push('Frozen food must stay frozen during transport. The receiving organization should bring a cooler.');
  }
  return { errors, warnings };
}

export function getPickupWindowState(pickupWindowEnd, now = new Date()) {
  const end = new Date(pickupWindowEnd).getTime();
  const diff = end - now.getTime();
  if (diff <= 0) return 'closed';
  if (diff <= 3 * 3600 * 1000) return 'closing_soon';
  return 'open';
}
