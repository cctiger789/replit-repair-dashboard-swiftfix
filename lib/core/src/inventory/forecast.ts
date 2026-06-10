export interface InventoryItem {
  sku: string;
  name: string;
  quantityOnHand: number;
  reorderThreshold: number;
  unitCost: number;
  repairKey: string;
}

export interface UsageRecord {
  repairKey: string;
  count: number;
}

export interface ForecastResult {
  sku: string;
  name: string;
  currentStock: number;
  projectedDemand: number;
  daysUntilStockout: number | null;
  recommendedReorderQty: number;
  urgency: "ok" | "low" | "critical";
}

export function forecastInventory(
  items: InventoryItem[],
  usageHistory: UsageRecord[],
  horizonDays = 14,
): ForecastResult[] {
  const usageMap = new Map(usageHistory.map((u) => [u.repairKey, u.count]));
  const totalUsage = usageHistory.reduce((s, u) => s + u.count, 0) || 1;
  const dailyRate = totalUsage / 30;

  return items.map((item) => {
    const keyUsage = usageMap.get(item.repairKey) ?? 0;
    const weight = keyUsage / totalUsage;
    const projectedDemand = Math.ceil(dailyRate * horizonDays * weight * 1.2);
    const daysUntilStockout = dailyRate * weight > 0
      ? Math.floor(item.quantityOnHand / (dailyRate * weight))
      : null;

    let recommendedReorderQty = Math.max(0, projectedDemand - item.quantityOnHand + item.reorderThreshold);
    let urgency: ForecastResult["urgency"] = "ok";
    if (item.quantityOnHand <= item.reorderThreshold) urgency = "low";
    if (daysUntilStockout !== null && daysUntilStockout < 7) urgency = "critical";

    return {
      sku: item.sku,
      name: item.name,
      currentStock: item.quantityOnHand,
      projectedDemand,
      daysUntilStockout,
      recommendedReorderQty,
      urgency,
    };
  });
}

export function generateReorderCsv(forecasts: ForecastResult[]): string {
  const lines = ["sku,name,current_stock,recommended_qty,urgency"];
  for (const f of forecasts.filter((f) => f.recommendedReorderQty > 0)) {
    lines.push(`${f.sku},${f.name},${f.currentStock},${f.recommendedReorderQty},${f.urgency}`);
  }
  return lines.join("\n");
}