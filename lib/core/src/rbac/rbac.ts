import { hasMinimumRole, type TenantRole } from "./tenant";

export function canAccessRoute(role: TenantRole, allowed: TenantRole[]): boolean {
  return allowed.some((r) => hasMinimumRole(role, r));
}

export const ROUTE_PERMISSIONS: Record<string, TenantRole[]> = {
  "orders:write": ["ADMIN", "OWNER", "OPS"],
  "orders:read": ["ADMIN", "OWNER", "OPS", "TECH", "SUPPORT"],
  "inventory:write": ["ADMIN", "OWNER", "OPS"],
  "inventory:read": ["ADMIN", "OWNER", "OPS", "TECH"],
  "payments:refund": ["ADMIN", "OWNER"],
  "payments:read": ["ADMIN", "OWNER", "OPS"],
  "ml:manage": ["ADMIN", "OWNER"],
  "tech:queue": ["TECH", "ADMIN", "OWNER"],
  "tenant:manage": ["OWNER"],
};