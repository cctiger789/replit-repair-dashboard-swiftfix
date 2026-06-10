export const TENANT_ROLES = ["OWNER", "ADMIN", "TECH", "OPS", "SUPPORT"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

export const ROLE_HIERARCHY: Record<TenantRole, number> = {
  OWNER: 100,
  ADMIN: 80,
  OPS: 60,
  TECH: 40,
  SUPPORT: 30,
};

export const DEFAULT_TENANT_ID = 1;
export const DEFAULT_TENANT_SLUG = "swiftfix";

export function hasMinimumRole(userRole: TenantRole, required: TenantRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[required];
}

export function mapLegacyRole(role: string): TenantRole {
  switch (role) {
    case "admin": return "ADMIN";
    case "technician": return "TECH";
    case "ops": return "OPS";
    case "viewer": return "SUPPORT";
    default: return "SUPPORT";
  }
}

export interface TenantContext {
  tenantId: number;
  tenantSlug: string;
  userId?: number;
  role: TenantRole;
  email?: string;
}