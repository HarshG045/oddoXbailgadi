/** Canonical roles from API: employee | manager | admin (lowercase). */

const KNOWN = new Set(['employee', 'manager', 'admin']);

export function normalizeRole(role) {
  if (role == null || role === '') return null;
  const r = String(role).trim().toLowerCase();
  return KNOWN.has(r) ? r : r;
}

/** User payload with role normalized when it matched a known role. */
export function normalizeUser(user) {
  if (!user) return null;
  const nr = normalizeRole(user.role);
  if (nr === user.role) return user;
  return { ...user, role: nr };
}

export function isEmployeeNav(role) {
  return normalizeRole(role) === 'employee';
}

export function isManagerNav(role) {
  return normalizeRole(role) === 'manager';
}

export function isAdminNav(role) {
  return normalizeRole(role) === 'admin';
}

/** Manager or admin: can load approval queue and open approval detail routes. */
export function seesApprovalQueue(role) {
  return isManagerNav(role) || isAdminNav(role);
}

export function roleDashboardLabel(role) {
  if (isAdminNav(role)) return 'Admin dashboard';
  if (isManagerNav(role)) return 'Approver dashboard';
  if (isEmployeeNav(role)) return 'Employee dashboard';
  return 'Dashboard';
}

export function canSubmitExpense(role) {
  return isEmployeeNav(role) || isAdminNav(role);
}
