const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
};

const STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

const RULE_TYPES = {
  SEQUENTIAL: 'sequential',
  PERCENTAGE: 'percentage',
  SPECIFIC: 'specific',
  HYBRID: 'hybrid',
};

module.exports = { ROLES, STATUSES, RULE_TYPES };
