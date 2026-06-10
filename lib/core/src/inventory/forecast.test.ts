import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { forecastInventory, generateReorderCsv } from "./forecast";

describe("inventory forecast", () => {
  const items = [
    { sku: "A", name: "Part A", quantityOnHand: 3, reorderThreshold: 5, unitCost: 10, repairKey: "screen" },
    { sku: "B", name: "Part B", quantityOnHand: 20, reorderThreshold: 5, unitCost: 8, repairKey: "battery" },
  ];

  it("forecasts demand and urgency", () => {
    const results = forecastInventory(items, [{ repairKey: "screen", count: 20 }, { repairKey: "battery", count: 5 }]);
    assert.equal(results.length, 2);
    const screen = results.find((r) => r.sku === "A");
    assert.ok(screen);
    assert.ok(["low", "critical"].includes(screen.urgency));
  });

  it("generates reorder CSV", () => {
    const results = forecastInventory(items, [{ repairKey: "screen", count: 30 }]);
    const csv = generateReorderCsv(results);
    assert.ok(csv.startsWith("sku,name,current_stock,recommended_qty,urgency"));
  });
});