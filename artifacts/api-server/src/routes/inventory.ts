import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, partsInventoryTable, ordersTable, purchaseOrdersTable } from "@workspace/db";
import { forecastInventory, generateReorderCsv } from "@workspace/core";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();
router.use(requireAdmin);

router.get("/inventory", async (_req, res): Promise<void> => {
  const items = await db.select().from(partsInventoryTable);
  const lowStock = items.filter((i) => i.quantityOnHand <= i.reorderThreshold);
  res.json({ data: items, meta: { lowStockCount: lowStock.length, lowStock } });
});

router.post("/inventory", async (req, res): Promise<void> => {
  const schema = z.object({
    sku: z.string(),
    name: z.string(),
    repairKey: z.string(),
    partTier: z.string(),
    quantityOnHand: z.number().int().min(0),
    reorderThreshold: z.number().int().min(0).default(5),
    unitCost: z.number().positive(),
    supplier: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [item] = await db.insert(partsInventoryTable).values(parsed.data).returning();
  res.status(201).json({ data: item });
});

router.patch("/inventory/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({
    quantityOnHand: z.number().int().min(0).optional(),
    reorderThreshold: z.number().int().min(0).optional(),
    unitCost: z.number().positive().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [item] = await db.update(partsInventoryTable).set(parsed.data).where(eq(partsInventoryTable.id, id)).returning();
  if (!item) throw new ApiError("NOT_FOUND", "Inventory item not found", 404);
  res.json({ data: item });
});

router.get("/inventory/alerts", async (_req, res): Promise<void> => {
  const low = await db.select().from(partsInventoryTable)
    .where(sql`${partsInventoryTable.quantityOnHand} <= ${partsInventoryTable.reorderThreshold}`);
  res.json({ data: low });
});

router.get("/inventory/forecast", async (_req, res): Promise<void> => {
  const items = await db.select().from(partsInventoryTable);
  const orders = await db.select().from(ordersTable);
  const usageMap = new Map<string, number>();
  for (const o of orders) {
    const key = o.repairTypeName.toLowerCase().includes("screen") ? "screen"
      : o.repairTypeName.toLowerCase().includes("battery") ? "battery"
      : o.repairTypeName.toLowerCase().includes("charging") ? "charging_port" : "screen";
    usageMap.set(key, (usageMap.get(key) ?? 0) + 1);
  }
  const usageHistory = [...usageMap.entries()].map(([repairKey, count]) => ({ repairKey, count }));
  const forecast = forecastInventory(items, usageHistory.length ? usageHistory : [{ repairKey: "screen", count: 5 }]);
  res.json({ data: forecast });
});

router.get("/inventory/reorder", async (req, res): Promise<void> => {
  const items = await db.select().from(partsInventoryTable);
  const usageHistory = items.map((i) => ({ repairKey: i.repairKey, count: Math.max(2, 20 - i.quantityOnHand) }));
  const forecast = forecastInventory(items, usageHistory);
  const csv = generateReorderCsv(forecast);

  if (req.query.format === "csv") {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=reorder.csv");
    res.send(csv);
    return;
  }

  res.json({ data: forecast.filter((f) => f.recommendedReorderQty > 0), csv });
});

// Phase 8: Purchase Orders (vendor restock)
router.get("/inventory/purchase-orders", async (req: any, res): Promise<void> => {
  const tenantId = req.tenant?.tenantId ?? 1;
  const pos = await db.select().from(purchaseOrdersTable).where(eq(purchaseOrdersTable.tenantId, tenantId)).limit(50);
  res.json({ data: pos });
});

router.post("/inventory/purchase-orders", async (req: any, res): Promise<void> => {
  const tenantId = req.tenant?.tenantId ?? 1;
  const schema = z.object({
    vendor: z.string(),
    sku: z.string(),
    quantity: z.number().int().positive(),
    unitCost: z.number().positive(),
    expectedAt: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [po] = await db.insert(purchaseOrdersTable).values({
    tenantId,
    vendor: parsed.data.vendor,
    sku: parsed.data.sku,
    quantity: parsed.data.quantity,
    unitCost: parsed.data.unitCost,
    expectedAt: parsed.data.expectedAt ? new Date(parsed.data.expectedAt) : null,
    status: "draft",
  }).returning();
  res.status(201).json({ data: po });
});

export default router;