export const PERMISSIONS = Object.freeze({
  CLIENTS_VIEW: "clients:view",
  CLIENTS_MANAGE: "clients:manage",
  CASES_VIEW: "cases:view",
  CASES_MANAGE: "cases:manage",
  DOCUMENTS_VERIFY: "documents:verify",
  BOOKINGS_MANAGE: "bookings:manage",
  FINANCE_VIEW: "finance:view",
  FINANCE_MANAGE: "finance:manage",
  TEAM_MANAGE: "team:manage",
  SETTINGS_MANAGE: "settings:manage",
});

export const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

export function hasPermission(userWithRole, permission) {
  const role = userWithRole?.role;
  if (!role) return false;
  if (role.isOwner === true) return true;
  if (!Array.isArray(role.permissions)) return false;
  return role.permissions.includes(permission);
}
