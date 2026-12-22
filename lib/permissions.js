// Server-side role permissions. Never trust roles sent by the browser.
const PERMISSIONS = {
  'donation:create': ['donor'],
  'donation:edit': ['donor'],
  'donation:cancel': ['donor', 'admin'],
  'donation:moderate': ['admin'],
  'request:create': ['welfare'],
  'request:respond': ['donor'],
  'pickup:verify': ['welfare'],
  'pickup:complete': ['welfare'],
  'org:review': ['admin'],
  'user:view': ['admin'],
  'user:suspend': ['admin'],
  'report:export': ['admin'],
  'analytics:view': ['admin'],
  'ai:insights': ['admin'],
  'settings:manage': ['admin'],
  'activity:view': ['admin'],
};

export function can(user, permission) {
  if (!user) return false;
  if (user.role === 'admin' && !permission.startsWith('donation:create')) return true;
  return (PERMISSIONS[permission] || []).includes(user.role);
}

export function isAdmin(user) {
  return user?.role === 'admin';
}
