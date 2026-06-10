import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, tenantsTable, tenantUsersTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/admin-auth";
import { requireTenantRole, type RequestWithTenant } from "../middlewares/tenant";
import { signJwt, DEFAULT_TENANT_SLUG } from "@workspace/core";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

router.get("/tenants/current", async (req: RequestWithTenant, res): Promise<void> => {
  const slug = (req.headers["x-tenant-slug"] as string) ?? DEFAULT_TENANT_SLUG;
  const [tenant] = await db.select().from(tenantsTable).where(eq(tenantsTable.slug, slug));
  if (!tenant) {
    res.json({ data: { id: 1, name: "SwiftFix", slug: DEFAULT_TENANT_SLUG, brandingJson: null } });
    return;
  }
  res.json({ data: tenant });
});

router.get("/tenants", requireAdmin, async (_req, res): Promise<void> => {
  const tenants = await db.select().from(tenantsTable);
  res.json({ data: tenants });
});

router.post("/tenants", requireAdmin, requireTenantRole("OWNER", "ADMIN"), async (req: RequestWithTenant, res): Promise<void> => {
  const schema = z.object({
    name: z.string().min(2),
    slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
    plan: z.enum(["starter", "pro", "enterprise"]).default("starter"),
    brandingJson: z.object({
      logoUrl: z.string().optional(),
      primaryColor: z.string().optional(),
      displayName: z.string().optional(),
    }).optional(),
    ownerEmail: z.string().email(),
    ownerName: z.string(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [tenant] = await db.insert(tenantsTable).values({
    name: parsed.data.name,
    slug: parsed.data.slug,
    plan: parsed.data.plan,
    brandingJson: parsed.data.brandingJson ? JSON.stringify(parsed.data.brandingJson) : null,
  }).returning();

  const [owner] = await db.insert(tenantUsersTable).values({
    tenantId: tenant.id,
    email: parsed.data.ownerEmail,
    name: parsed.data.ownerName,
    role: "OWNER",
    passwordHash: process.env.DEFAULT_TENANT_PASSWORD ?? "swiftfix",
  }).returning();

  await db.update(tenantsTable).set({ ownerUserId: owner.id }).where(eq(tenantsTable.id, tenant.id));

  res.status(201).json({ data: tenant });
});

router.post("/tenants/switch", requireAdmin, async (req: RequestWithTenant, res): Promise<void> => {
  const schema = z.object({ tenantId: z.number() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [tenant] = await db.select().from(tenantsTable).where(eq(tenantsTable.id, parsed.data.tenantId));
  if (!tenant) throw new ApiError("NOT_FOUND", "Tenant not found", 404);

  const role = req.tenant?.role ?? "ADMIN";
  const jwt = signJwt({
    sub: String(req.tenant?.userId ?? "admin"),
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    role,
    email: req.tenant?.email,
    userId: req.tenant?.userId,
  });

  res.json({ data: { tenant, token: jwt } });
});

router.get("/tenants/:id/users", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const users = await db.select().from(tenantUsersTable).where(eq(tenantUsersTable.tenantId, id));
  res.json({ data: users });
});

export default router;