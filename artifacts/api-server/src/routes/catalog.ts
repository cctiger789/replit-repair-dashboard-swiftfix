import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, devicesTable, repairTypesTable, pricingRulesTable } from "@workspace/db";
import { getQuote, pricingRuleFromDb, getCachedQuote, setCachedQuote, buildQuoteCacheKey, type DeviceTier } from "@workspace/core";
import {
  GetPricingQueryParams,
  GetPricingResponse,
  ListDevicesResponse,
  ListRepairTypesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function loadPricingRules() {
  const rows = await db.select().from(pricingRulesTable);
  return rows.map(pricingRuleFromDb);
}

router.get("/devices", async (_req, res): Promise<void> => {
  const devices = await db.select().from(devicesTable);
  res.json(ListDevicesResponse.parse(devices));
});

router.get("/repair-types", async (_req, res): Promise<void> => {
  const types = await db.select().from(repairTypesTable);
  res.json(ListRepairTypesResponse.parse(types));
});

router.get("/devices/:id/repairs", async (req, res): Promise<void> => {
  const deviceId = Number(req.params.id);
  if (Number.isNaN(deviceId)) {
    res.status(400).json({ error: "Invalid device ID" });
    return;
  }

  const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, deviceId));
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }

  const repairTypes = await db.select().from(repairTypesTable);
  res.json({ device, repairTypes });
});

router.get("/pricing", async (req, res): Promise<void> => {
  const parsed = GetPricingQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { deviceId, repairTypeId, partTier, shippingSpeed } = parsed.data;

  const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, deviceId));
  const [repairType] = await db.select().from(repairTypesTable).where(eq(repairTypesTable.id, repairTypeId));

  if (!device || !repairType) {
    res.status(404).json({ error: "Device or repair type not found" });
    return;
  }

  const cacheKey = buildQuoteCacheKey({ deviceId, repairTypeId, partTier, shippingSpeed });
  const cached = await getCachedQuote<ReturnType<typeof getQuote>>(cacheKey);
  if (cached) {
    res.json(GetPricingResponse.parse({
      partCost: cached.partCost,
      labor: cached.labor,
      shippingCost: cached.shipping,
      addOnCost: cached.addOns,
      total: cached.total,
      breakdown: cached.breakdown,
    }));
    return;
  }

  const rules = await loadPricingRules();
  const quote = getQuote({
    repairTypeName: repairType.name,
    baseLabor: repairType.baseLabor,
    requiresPartTier: repairType.requiresPartTier,
    deviceTier: (device.deviceTier ?? "mainstream") as DeviceTier,
    isPremium: device.isPremium,
    partTier,
    shippingMethod: shippingSpeed,
    rules,
  });

  await setCachedQuote(cacheKey, quote);

  res.json(GetPricingResponse.parse({
    partCost: quote.partCost,
    labor: quote.labor,
    shippingCost: quote.shipping,
    addOnCost: quote.addOns,
    total: quote.total,
    breakdown: quote.breakdown,
  }));
});

export default router;