import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, tenantsTable, tenantUsersTable } from "@workspace/db";
import {
  verifyJwt, signJwt, mapLegacyRole, DEFAULT_TENANT_ID, DEFAULT_TENANT_SLUG,
  type TenantRole,
} from "@workspace/core";
import type { RequestWithTenant } from "./tenant";

const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "swiftfix-admin-dev";
const TECH_TOKEN = process.env.TECH_TOKEN ?? "swiftfix-tech-dev";
const OPS_TOKEN = process.env.OPS_TOKEN ?? "swiftfix-ops-dev";

export type AdminRole = "admin" | "technician" | "ops" | "viewer";

const TOKEN_ROLES: Record<string, AdminRole> = {
  [ADMIN_TOKEN]: "admin",
  [TECH_TOKEN]: "technician",
  [OPS_TOKEN]: "ops",
};

const LEGACY_TO_TENANT: Record<AdminRole, TenantRole> = {
  admin: "ADMIN",
  technician: "TECH",
  ops: "OPS",
  viewer: "SUPPORT",
};

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : (req.headers["x-admin-token"] as string | undefined);

  if (!token) {
    res.status(401).json({ error: "Unauthorized — admin token required" });
    return;
  }

  const jwtPayload = verifyJwt(token);
  if (jwtPayload) {
    (req as RequestWithTenant).tenant = {
      tenantId: jwtPayload.tenantId,
      tenantSlug: jwtPayload.tenantSlug,
      role: jwtPayload.role,
      email: jwtPayload.email,
      userId: jwtPayload.userId,
    };
    (req as Request & { adminRole?: AdminRole }).adminRole = jwtPayload.role === "TECH" ? "technician"
      : jwtPayload.role === "OPS" ? "ops" : "admin";
    next();
    return;
  }

  const legacyRole = TOKEN_ROLES[token] ?? (token === ADMIN_TOKEN ? "admin" : null);
  if (!legacyRole) {
    res.status(401).json({ error: "Unauthorized — invalid token" });
    return;
  }

  (req as Request & { adminRole?: AdminRole }).adminRole = legacyRole;
  (req as RequestWithTenant).tenant = {
    tenantId: DEFAULT_TENANT_ID,
    tenantSlug: DEFAULT_TENANT_SLUG,
    role: LEGACY_TO_TENANT[legacyRole],
  };
  next();
}

export function requireRole(...roles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = (req as Request & { adminRole?: AdminRole }).adminRole;
    if (!role || !roles.includes(role)) {
      if (role === "admin") { next(); return; }
      res.status(403).json({ error: "Forbidden — insufficient role" });
      return;
    }
    next();
  };
}

export async function validateAdminCredentials(
  username: string,
  password: string,
  tenantSlug = DEFAULT_TENANT_SLUG,
): Promise<{ token: string; role: AdminRole; jwt: string; tenantRole: TenantRole } | null> {
  const [tenant] = await db.select().from(tenantsTable).where(eq(tenantsTable.slug, tenantSlug));
  const tenantId = tenant?.id ?? DEFAULT_TENANT_ID;
  const slug = tenant?.slug ?? DEFAULT_TENANT_SLUG;

  const [user] = await db.select().from(tenantUsersTable)
    .where(eq(tenantUsersTable.email, username));

  if (user && user.passwordHash === password && user.tenantId === tenantId) {
    const tenantRole = user.role as TenantRole;
    const legacyRole: AdminRole = tenantRole === "TECH" ? "technician" : tenantRole === "OPS" ? "ops" : "admin";
    const jwt = signJwt({
      sub: String(user.id),
      tenantId,
      tenantSlug: slug,
      role: tenantRole,
      email: user.email,
      userId: user.id,
    });
    return { token: jwt, jwt, role: legacyRole, tenantRole };
  }

  const expectedUser = process.env.ADMIN_USERNAME ?? "admin";
  const expectedPass = process.env.ADMIN_PASSWORD ?? "swiftfix";
  if (username === expectedUser && password === expectedPass) {
    const jwt = signJwt({ sub: "legacy-admin", tenantId, tenantSlug: slug, role: "ADMIN", email: username });
    return { token: ADMIN_TOKEN, jwt, role: "admin", tenantRole: "ADMIN" };
  }

  const techUser = process.env.TECH_USERNAME ?? "tech";
  const techPass = process.env.TECH_PASSWORD ?? "swiftfix";
  if (username === techUser && password === techPass) {
    const jwt = signJwt({ sub: "legacy-tech", tenantId, tenantSlug: slug, role: "TECH", email: username });
    return { token: TECH_TOKEN, jwt, role: "technician", tenantRole: "TECH" };
  }

  return null;
}