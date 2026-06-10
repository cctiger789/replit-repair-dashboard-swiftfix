import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, promoCodesTable, pricingRulesTable, priceAuditLogTable } from "@workspace/db";
import { applyPromoCode } from "@workspace/core";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

const applyPromoSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().positive(),
});

router.get("/pricing/rules", async (_req, res): Promise<void> => {
  const rules = await db.select().from(pricingRulesTable);
  res.json({ data: rules });
});

router.post("/pricing/apply-promo", async (req, res): Promise<void> => {
  const parsed = applyPromoSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);
  }

  const [promo] = await db.select().from(promoCodesTable).where(eq(promoCodesTable.code, parsed.data.code.toUpperCase()));
  if (!promo) {
    throw new ApiError("PROMO_INVALID", "Promo code not found", 404);
  }

  const result = applyPromoCode(parsed.data.subtotal, {
    code: promo.code,
    discountType: promo.discountType as "percent" | "flat",
    discountValue: promo.discountValue,
    minOrderTotal: promo.minOrderTotal ?? 0,
    maxUses: promo.maxUses,
    usedCount: promo.usedCount,
    active: promo.active,
    expiresAt: promo.expiresAt,
  });

  if (!result.valid) {
    throw new ApiError("PROMO_INVALID", result.message, 400);
  }

  res.json({ data: result });
});

router.post("/pricing/audit", requireAdmin, async (req, res): Promise<void> => {
  const schema = z.object({
    entityType: z.string(),
    entityId: z.number().optional(),
    changeType: z.string(),
    previousValue: z.number().optional(),
    newValue: z.number().optional(),
    metadata: z.string().optional(),
    actorId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);
  }

  const [log] = await db.insert(priceAuditLogTable).values(parsed.data).returning();
  res.status(201).json({ data: log });
});

export default router;