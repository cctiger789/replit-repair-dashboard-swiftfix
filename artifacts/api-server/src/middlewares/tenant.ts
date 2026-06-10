import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, tenantsTable } from "@workspace/db";
import {
  verifyJwt, DEFAULT_TENANT_ID, DEFAULT_TENANT_SLUG,
  type TenantContext, type TenantRole,
} from "@workspace/core";

export type RequestWithTenant = Request & { tenant?: TenantContext };

export async function resolveTenant(req: RequestWithTenant): Promise<TenantContext> {
  const existing = req.tenant;
  if (existing) return existing;

  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
  if (token) {
    const payload = verifyJwt(token);
    if (payload) {
      return {
        tenantId: payload.tenantId,
        tenantSlug: payload.tenantSlug,
        role: payload.role,
        email: payload.email,
        userId: payload.userId,
      };
    }
  }

  const slug = (req.headers["x-tenant-slug"] as string) ?? DEFAULT_TENANT_SLUG;
  const [tenant] = await db.select().from(tenantsTable).where(eq(tenantsTable.slug, slug));
  return {
    tenantId: tenant?.id ?? DEFAULT_TENANT_ID,
    tenantSlug: slug,
    role: "SUPPORT",
  };
}

export function tenantMiddleware() {
  return async (req: RequestWithTenant, _res: Response, next: NextFunction): Promise<void> => {
    try {
      req.tenant = await resolveTenant(req);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireTenantRole(...roles: TenantRole[]) {
  return (req: RequestWithTenant, res: Response, next: NextFunction): void => {
    const role = req.tenant?.role;
    if (!role) {
      res.status(401).json({ error: "Tenant context required" });
      return;
    }
    if (role === "OWNER" || roles.includes(role)) {
      next();
      return;
    }
    const hierarchy: Record<TenantRole, number> = { OWNER: 100, ADMIN: 80, OPS: 60, TECH: 40, SUPPORT: 30 };
    const ok = roles.some((r) => hierarchy[role] >= hierarchy[r]);
    if (!ok) {
      res.status(403).json({ error: "Insufficient tenant role" });
      return;
    }
    next();
  };
}