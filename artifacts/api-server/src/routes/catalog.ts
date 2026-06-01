import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, devicesTable, repairTypesTable } from "@workspace/db";
import {
  GetPricingQueryParams,
  GetPricingResponse,
  ListDevicesResponse,
  ListRepairTypesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Pricing config
const PART_COST_MAP: Record<string, Record<string, number>> = {
  oem: { screen: 80, battery: 40, back_glass: 35, charging_port: 25, camera_lens: 30, diagnostic: 0, other: 20 },
  premium: { screen: 55, battery: 30, back_glass: 25, charging_port: 20, camera_lens: 22, diagnostic: 0, other: 15 },
  standard: { screen: 30, battery: 18, back_glass: 18, charging_port: 14, camera_lens: 15, diagnostic: 0, other: 10 },
};

const SHIPPING_COST_MAP: Record<string, number> = {
  overnight: 35,
  two_day: 20,
  ground: 8,
};

router.get("/devices", async (_req, res): Promise<void> => {
  const devices = await db.select().from(devicesTable);
  res.json(ListDevicesResponse.parse(devices));
});

router.get("/repair-types", async (_req, res): Promise<void> => {
  const types = await db.select().from(repairTypesTable);
  res.json(ListRepairTypesResponse.parse(types));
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

  // Determine part cost key from repair type name
  const repairKey = repairType.name.toLowerCase().replace(/\s+/g, "_").replace("_replacement", "").trim();
  const tierCosts = PART_COST_MAP[partTier] ?? PART_COST_MAP["standard"];
  let partCost = 0;
  if (repairType.requiresPartTier) {
    const matched = Object.entries(tierCosts).find(([k]) => repairKey.includes(k));
    partCost = matched ? matched[1] : (tierCosts.other ?? 20);
    // Premium device multiplier
    if (device.isPremium) partCost = Math.round(partCost * 1.4);
  }

  // Labor: base + premium device adjustment
  let labor = repairType.baseLabor;
  if (device.isPremium) labor = Math.round(labor * 1.35);

  const shippingCost = SHIPPING_COST_MAP[shippingSpeed] ?? 20;
  const total = partCost + labor + shippingCost;

  const tierLabel = { oem: "OEM Grade", premium: "Premium Aftermarket", standard: "Standard Aftermarket" }[partTier] ?? partTier;
  const speedLabel = { overnight: "Overnight", two_day: "2-Day", ground: "Ground" }[shippingSpeed] ?? shippingSpeed;

  res.json(GetPricingResponse.parse({
    partCost,
    labor,
    shippingCost,
    addOnCost: 0,
    total,
    breakdown: `Part (${tierLabel}): $${partCost} + Labor: $${labor} + Return shipping (${speedLabel}): $${shippingCost}`,
  }));
});

export default router;
