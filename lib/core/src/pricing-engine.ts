export type PartTier = "oem" | "premium" | "standard";
export type ShippingMethod = "overnight" | "two_day" | "ground";
export type DeviceTier = "premium" | "mainstream" | "budget" | "foldable";

export interface PricingRule {
  ruleKey: string;
  ruleType: "labor_multiplier" | "part_multiplier" | "flat_addon" | "shipping_override";
  deviceTier?: DeviceTier | null;
  repairKey?: string | null;
  partTier?: PartTier | null;
  value: number;
}

export interface QuoteInput {
  repairTypeName: string;
  baseLabor: number;
  requiresPartTier: boolean;
  deviceTier: DeviceTier;
  isPremium: boolean;
  partTier: PartTier;
  shippingMethod: ShippingMethod;
  addOns?: number;
  rules?: PricingRule[];
}

export interface QuoteBreakdown {
  partCost: number;
  labor: number;
  shipping: number;
  addOns: number;
  total: number;
  breakdown: string;
}

const PART_COST_MAP: Record<PartTier, Record<string, number>> = {
  oem: {
    screen: 80,
    battery: 40,
    back_glass: 35,
    charging_port: 25,
    camera_lens: 30,
    diagnostic: 0,
    other: 20,
  },
  premium: {
    screen: 55,
    battery: 30,
    back_glass: 25,
    charging_port: 20,
    camera_lens: 22,
    diagnostic: 0,
    other: 15,
  },
  standard: {
    screen: 30,
    battery: 18,
    back_glass: 18,
    charging_port: 14,
    camera_lens: 15,
    diagnostic: 0,
    other: 10,
  },
};

const SHIPPING_COST_MAP: Record<ShippingMethod, number> = {
  overnight: 35,
  two_day: 20,
  ground: 8,
};

const LABOR_MARGIN_BY_TIER: Record<DeviceTier, number> = {
  premium: 1.35,
  mainstream: 1.0,
  budget: 0.85,
  foldable: 1.5,
};

const PART_MULTIPLIER_BY_TIER: Record<DeviceTier, number> = {
  premium: 1.4,
  mainstream: 1.0,
  budget: 0.9,
  foldable: 1.6,
};

function repairKeyFromName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_").replace(/_replacement/g, "").trim();
}

function resolvePartCost(repairKey: string, partTier: PartTier): number {
  const tierCosts = PART_COST_MAP[partTier] ?? PART_COST_MAP.standard;
  const matched = Object.entries(tierCosts).find(([key]) => repairKey.includes(key));
  return matched ? matched[1] : (tierCosts.other ?? 20);
}

function applyRules(
  base: { partCost: number; labor: number; shipping: number; addOns: number },
  input: QuoteInput,
  repairKey: string,
): { partCost: number; labor: number; shipping: number; addOns: number } {
  let { partCost, labor, shipping, addOns } = base;
  const rules = input.rules ?? [];

  for (const rule of rules) {
    if (rule.deviceTier && rule.deviceTier !== input.deviceTier) continue;
    if (rule.partTier && rule.partTier !== input.partTier) continue;
    if (rule.repairKey && !repairKey.includes(rule.repairKey)) continue;

    switch (rule.ruleType) {
      case "labor_multiplier":
        labor = Math.round(labor * rule.value);
        break;
      case "part_multiplier":
        partCost = Math.round(partCost * rule.value);
        break;
      case "flat_addon":
        addOns += rule.value;
        break;
      case "shipping_override":
        shipping = rule.value;
        break;
    }
  }

  return { partCost, labor, shipping, addOns };
}

export function getQuote(input: QuoteInput): QuoteBreakdown {
  const repairKey = repairKeyFromName(input.repairTypeName);
  const tierCosts = PART_COST_MAP[input.partTier] ?? PART_COST_MAP.standard;

  let partCost = 0;
  if (input.requiresPartTier) {
    partCost = resolvePartCost(repairKey, input.partTier);
    const tierMultiplier = PART_MULTIPLIER_BY_TIER[input.deviceTier] ?? 1;
    partCost = Math.round(partCost * tierMultiplier);
    if (input.isPremium) partCost = Math.round(partCost * 1.1);
  }

  let labor = input.baseLabor;
  const laborMultiplier = LABOR_MARGIN_BY_TIER[input.deviceTier] ?? 1;
  labor = Math.round(labor * laborMultiplier);
  if (input.isPremium) labor = Math.round(labor * 1.1);

  const shipping = SHIPPING_COST_MAP[input.shippingMethod] ?? 20;
  const addOns = input.addOns ?? 0;

  const adjusted = applyRules({ partCost, labor, shipping, addOns }, input, repairKey);
  const total = adjusted.partCost + adjusted.labor + adjusted.shipping + adjusted.addOns;

  const tierLabel: Record<PartTier, string> = {
    oem: "OEM Grade",
    premium: "Premium Aftermarket",
    standard: "Standard Aftermarket",
  };
  const speedLabel: Record<ShippingMethod, string> = {
    overnight: "Overnight",
    two_day: "2-Day",
    ground: "Ground",
  };

  return {
    partCost: adjusted.partCost,
    labor: adjusted.labor,
    shipping: adjusted.shipping,
    addOns: adjusted.addOns,
    total,
    breakdown: `Part (${tierLabel[input.partTier]}): $${adjusted.partCost} + Labor: $${adjusted.labor} + Return shipping (${speedLabel[input.shippingMethod]}): $${adjusted.shipping}${adjusted.addOns > 0 ? ` + Add-ons: $${adjusted.addOns}` : ""}`,
  };
}

export function pricingRuleFromDb(row: {
  ruleKey: string;
  ruleType: string;
  deviceTier: string | null;
  repairKey: string | null;
  partTier: string | null;
  value: number;
}): PricingRule {
  return {
    ruleKey: row.ruleKey,
    ruleType: row.ruleType as PricingRule["ruleType"],
    deviceTier: (row.deviceTier as DeviceTier | null) ?? undefined,
    repairKey: row.repairKey,
    partTier: (row.partTier as PartTier | null) ?? undefined,
    value: row.value,
  };
}

export { PART_COST_MAP, SHIPPING_COST_MAP, LABOR_MARGIN_BY_TIER };