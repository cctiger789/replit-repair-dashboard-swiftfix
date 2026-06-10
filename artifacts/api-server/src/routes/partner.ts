import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db, apiKeysTable, ordersTable, tenantsTable } from "@workspace/db";
import { ApiError } from "../lib/api-error";
import { logAuditEvent } from "../lib/audit-logger";

const router: IRouter = Router();

// Simple API key auth for partner/B2B (Phase 6)
async function partnerKeyAuth(req: any, res: any, next: any) {
  const headerKey = req.headers["x-api-key"] as string | undefined;
  if (!headerKey) {
    res.status(401).json({ error: "Partner API key required (x-api-key)" });
    return;
  }
  // Find active keys and verify hash (demo: we compare sha256 of key to stored; in prod use bcrypt/scrypt)
  const keys = await db.select().from(apiKeysTable).where(and(eq(apiKeysTable.active, true)));
  let matched: any = null;
  for (const k of keys) {
    const h = createHmac("sha256", "swiftfix-partner-salt").update(headerKey).digest("hex");
    try {
      if (timingSafeEqual(Buffer.from(k.keyHash), Buffer.from(h))) {
        matched = k;
        break;
      }
    } catch {}
  }
  if (!matched) {
    res.status(401).json({ error: "Invalid partner key" });
    return;
  }
  // update last used (fire and forget)
  db.update(apiKeysTable).set({ lastUsedAt: new Date() }).where(eq(apiKeysTable.id, matched.id)).catch(() => {});
  (req as any).partner = { tenantId: matched.tenantId, keyId: matched.id, scopes: (matched.scopes || "").split(",") };
  next();
}

router.post("/partner/orders/bulk", partnerKeyAuth, async (req, res): Promise<void> => {
  const schema = z.object({
    orders: z.array(z.object({
      customerName: z.string(),
      customerEmail: z.string().email(),
      deviceId: z.number(),
      repairTypeId: z.number(),
      partTier: z.enum(["oem", "premium", "standard"]).default("standard"),
      shippingSpeed: z.enum(["overnight", "two_day", "ground"]).default("ground"),
      issueDescription: z.string().optional(),
    })).min(1).max(50),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const tenantId = (req as any).partner?.tenantId ?? 1;
  const created: any[] = [];
  for (const o of parsed.data.orders) {
    const orderNumber = `SF-P-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const [ins] = await db.insert(ordersTable).values({
      orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      contactPreference: "text",
      deviceId: o.deviceId,
      deviceDisplayName: "Partner Device",
      repairTypeId: o.repairTypeId,
      repairTypeName: "Partner Repair",
      partTier: o.partTier,
      shippingSpeed: o.shippingSpeed,
      status: "pending",
      tenantId,
      totalPrice: 0, // partner billed monthly or separate
      issueDescription: o.issueDescription ?? null,
      isPaid: false,
    }).returning();
    created.push(ins);
    await logAuditEvent({ entityType: "order", entityId: ins.id, action: "partner_bulk_create", actor: `partner:${(req as any).partner?.keyId}`, metadata: { tenantId } });
  }
  res.status(201).json({ data: { created: created.length, orders: created } });
});

router.get("/partner/orders", partnerKeyAuth, async (req, res): Promise<void> => {
  const tenantId = (req as any).partner?.tenantId ?? 1;
  const list = await db.select().from(ordersTable).where(eq(ordersTable.tenantId, tenantId)).limit(100);
  res.json({ data: list });
});

export default router;
