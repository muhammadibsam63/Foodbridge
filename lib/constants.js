// Shared constants for FoodBridge. Safe to import from both server and client code.

export const APP_NAME = 'FoodBridge';
export const APP_TAGLINE = 'Rescue Food. Reduce Waste. Feed Hope.';
export const APP_CITY = 'Karachi';

export const ROLES = { DONOR: 'donor', WELFARE: 'welfare', VOLUNTEER: 'volunteer', ADMIN: 'admin' };
export const ROLE_HOME = { donor: '/donor', welfare: '/welfare', volunteer: '/volunteer', admin: '/admin' };
export const ROLE_LABEL = {
  donor: 'Donor',
  welfare: 'Welfare Organization',
  volunteer: 'Volunteer',
  admin: 'Administrator',
};

export const DONATION_STATUSES = [
  'draft',
  'available',
  'requested',
  'accepted',
  'ready_for_pickup',
  'picked_up',
  'completed',
  'cancelled',
  'rejected',
  'expired',
  'disputed',
];

export const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'completed', 'expired'];
export const VERIFICATION_STATUSES = ['active', 'used', 'expired', 'revoked'];

export const STATUS_META = {
  draft: { label: 'Draft', tone: 'slate' },
  available: { label: 'Available', tone: 'mint' },
  requested: { label: 'Requested', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'green' },
  ready_for_pickup: { label: 'Ready for pickup', tone: 'dark' },
  awaiting_ready: { label: 'Awaiting ready', tone: 'amber' },
  picked_up: { label: 'Picked up', tone: 'green' },
  completed: { label: 'Completed', tone: 'dark' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  rejected: { label: 'Rejected', tone: 'red' },
  expired: { label: 'Expired', tone: 'slate' },
  disputed: { label: 'Disputed', tone: 'red' },
  pending: { label: 'Pending', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  used: { label: 'Used', tone: 'dark' },
  active: { label: 'Active', tone: 'green' },
  revoked: { label: 'Revoked', tone: 'red' },
  suspended: { label: 'Suspended', tone: 'red' },
  verified: { label: 'Verified', tone: 'green' },
  unverified: { label: 'Not verified', tone: 'amber' },
};

export const CATEGORIES = [
  { value: 'cooked_meals', label: 'Cooked Meals', image: '/images/cooked.jpg', hint: 'Ready-to-eat dishes, rice, curries' },
  { value: 'bakery', label: 'Bakery', image: '/images/bakery.jpg', hint: 'Bread, naan, buns, cakes' },
  { value: 'fresh_produce', label: 'Fresh Produce', image: '/images/produce.jpg', hint: 'Vegetables and greens' },
  { value: 'fruits', label: 'Fruits', image: '/images/fruits.jpg', hint: 'Fresh fruit' },
  { value: 'dairy', label: 'Dairy', image: '/images/dairy.jpg', hint: 'Milk, yogurt, cheese' },
  { value: 'packaged_groceries', label: 'Packaged Groceries', image: '/images/rations.jpg', hint: 'Sealed packets, cans, jars' },
  { value: 'dry_rations', label: 'Dry Rations', image: '/images/rations.jpg', hint: 'Rice, flour, pulses, oil' },
  { value: 'beverages', label: 'Beverages', image: '/images/dairy.jpg', hint: 'Juices, water, drinks' },
  { value: 'other', label: 'Other', image: '/images/produce.jpg', hint: 'Any other food item' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));
export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value);
export const categoryLabel = (value) => CATEGORY_MAP[value]?.label || 'Other';
export const categoryImage = (value) => CATEGORY_MAP[value]?.image || '/images/produce.jpg';

export const UNITS = [
  { value: 'servings', label: 'Servings / meals' },
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'litres', label: 'Litres' },
  { value: 'boxes', label: 'Boxes' },
  { value: 'packs', label: 'Packs' },
  { value: 'pieces', label: 'Pieces' },
];
export const UNIT_VALUES = UNITS.map((u) => u.value);
export const UNIT_MAP = Object.fromEntries(UNITS.map((u) => [u.value, u.label]));
export const unitLabel = (value, short = false) => {
  if (short) return value;
  return { servings: 'servings', kg: 'kg', litres: 'litres', boxes: 'boxes', packs: 'packs', pieces: 'pieces' }[value] || value;
};

export const STORAGE_CONDITIONS = [
  { value: 'ambient', label: 'Ambient (room temperature)' },
  { value: 'refrigerated', label: 'Refrigerated (2–5°C)' },
  { value: 'frozen', label: 'Frozen (below -18°C)' },
  { value: 'hot_holding', label: 'Hot holding (above 60°C)' },
];
export const STORAGE_VALUES = STORAGE_CONDITIONS.map((s) => s.value);
export const STORAGE_MAP = Object.fromEntries(STORAGE_CONDITIONS.map((s) => [s.value, s.label]));

export const DONOR_TYPES = [
  'Restaurant',
  'Hotel',
  'Caterer',
  'Bakery',
  'Grocery Store',
  'Food Business',
  'Event Organizer',
  'Household',
  'Other',
];

export const VEHICLE_TYPES = ['Motorcycle', 'Car', 'Van / Pickup', 'Truck', 'Rickshaw / Loader', 'Other'];

// Approximate centres of Karachi areas. Used for discovery, distance ranking and map display.
// These are area-level coordinates, not anyone's private address.
export const KARACHI_AREAS = [
  { name: 'Clifton', lat: 24.8138, lng: 67.03 },
  { name: 'DHA (Defence)', lat: 24.8, lng: 67.065 },
  { name: 'Boat Basin', lat: 24.825, lng: 67.04 },
  { name: 'Saddar', lat: 24.86, lng: 67.02 },
  { name: 'Civil Lines', lat: 24.845, lng: 67.03 },
  { name: 'PECHS', lat: 24.87, lng: 67.06 },
  { name: 'Bahadurabad', lat: 24.879, lng: 67.07 },
  { name: 'Tariq Road', lat: 24.872, lng: 67.055 },
  { name: 'Garden', lat: 24.88, lng: 67.02 },
  { name: 'Lyari', lat: 24.87, lng: 66.995 },
  { name: 'Gulshan-e-Iqbal', lat: 24.92, lng: 67.085 },
  { name: 'Gulistan-e-Johar', lat: 24.935, lng: 67.125 },
  { name: 'Scheme 33', lat: 24.95, lng: 67.1 },
  { name: 'North Nazimabad', lat: 24.94, lng: 67.035 },
  { name: 'Nazimabad', lat: 24.91, lng: 67.03 },
  { name: 'Liaquatabad', lat: 24.905, lng: 67.045 },
  { name: 'Federal B Area', lat: 24.925, lng: 67.065 },
  { name: 'Gulberg', lat: 24.92, lng: 67.06 },
  { name: 'Orangi', lat: 24.95, lng: 66.98 },
  { name: 'Baldia', lat: 24.915, lng: 66.885 },
  { name: 'Keamari', lat: 24.835, lng: 66.975 },
  { name: 'Korangi', lat: 24.84, lng: 67.135 },
  { name: 'Landhi', lat: 24.855, lng: 67.19 },
  { name: 'Malir', lat: 24.89, lng: 67.2 },
  { name: 'Shah Faisal', lat: 24.885, lng: 67.155 },
  { name: 'Model Colony', lat: 24.895, lng: 67.17 },
  { name: 'Airport', lat: 24.9, lng: 67.16 },
  { name: 'New Karachi', lat: 24.97, lng: 67.07 },
  { name: 'Surjani Town', lat: 24.99, lng: 67.05 },
];
export const AREA_NAMES = KARACHI_AREAS.map((a) => a.name);
export const AREA_MAP = Object.fromEntries(KARACHI_AREAS.map((a) => [a.name, a]));

export const NOTIFICATION_TYPES = {
  REQUEST_NEW: 'request_new',
  REQUEST_ACCEPTED: 'request_accepted',
  REQUEST_REJECTED: 'request_rejected',
  REQUEST_CANCELLED: 'request_cancelled',
  PICKUP_READY: 'pickup_ready',
  PICKUP_VERIFIED: 'pickup_verified',
  DONATION_COMPLETED: 'donation_completed',
  DONATION_CANCELLED: 'donation_cancelled',
  DONATION_EXPIRED: 'donation_expired',
  ORG_VERIFICATION: 'org_verification',
  ACCOUNT: 'account',
  ADMIN_ALERT: 'admin_alert',
  SYSTEM: 'system',
  EXPIRY_REMINDER: 'expiry_reminder',
  DONATION_DISPUTED: 'donation_disputed',
  REPORT_UPDATE: 'report_update',
};

// Notification categories drive per-user opt-out preferences
// (User.notificationPreferences). Every type maps to exactly one category;
// 'account' is security-critical and cannot be opted out of.
export const NOTIFICATION_CATEGORIES = ['requests', 'pickups', 'donations', 'reminders', 'account', 'system'];
export const NOTIFICATION_CATEGORY_BY_TYPE = {
  request_new: 'requests',
  request_accepted: 'requests',
  request_rejected: 'requests',
  request_cancelled: 'requests',
  pickup_ready: 'pickups',
  pickup_verified: 'pickups',
  donation_completed: 'donations',
  donation_cancelled: 'donations',
  donation_expired: 'donations',
  donation_disputed: 'donations',
  expiry_reminder: 'reminders',
  org_verification: 'account',
  account: 'account',
  report_update: 'account',
  admin_alert: 'system',
  system: 'system',
};
export const notificationCategoryForType = (type) => NOTIFICATION_CATEGORY_BY_TYPE[type] || 'system';

// Food-safety declaration fields (all optional on a donation).
export const ALLERGENS = [
  'peanuts', 'tree_nuts', 'milk', 'eggs', 'wheat_gluten', 'soy', 'fish',
  'shellfish', 'sesame', 'mustard', 'none_declared', 'unknown',
];
export const PACKAGING_VALUES = [
  'sealed_containers', 'foil_trays', 'plastic_bags', 'cardboard_boxes',
  'original_packaging', 'bulk_unpackaged', 'other',
];

// Abuse / safety reports.
export const REPORT_TARGET_TYPES = ['donation', 'user', 'organization', 'request', 'other'];
export const REPORT_CATEGORIES = [
  'unsafe_food', 'misleading_listing', 'no_show', 'harassment',
  'fraud', 'spam', 'other',
];
export const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'dismissed'];


export const SAFETY_DISCLAIMER =
  'FoodBridge does not certify food as safe. Donors declare the details. Receiving organizations must inspect the food before accepting it.';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'soonest', label: 'Pickup soonest' },
  { value: 'quantity', label: 'Largest quantity' },
];
