import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getQuote } from "./pricing-engine";

describe("getQuote", () => {
  it("calculates screen replacement for mainstream device", () => {
    const quote = getQuote({
      repairTypeName: "Screen Replacement",
      baseLabor: 45,
      requiresPartTier: true,
      deviceTier: "mainstream",
      isPremium: false,
      partTier: "premium",
      shippingMethod: "two_day",
    });

    assert.equal(quote.partCost, 55);
    assert.equal(quote.labor, 45);
    assert.equal(quote.shipping, 20);
    assert.equal(quote.total, 120);
  });

  it("applies foldable labor multiplier", () => {
    const quote = getQuote({
      repairTypeName: "Screen Replacement",
      baseLabor: 50,
      requiresPartTier: true,
      deviceTier: "foldable",
      isPremium: true,
      partTier: "oem",
      shippingMethod: "overnight",
    });

    assert.ok(quote.labor > 50);
    assert.ok(quote.partCost > 80);
    assert.equal(quote.shipping, 35);
  });

  it("returns zero part cost for diagnostic", () => {
    const quote = getQuote({
      repairTypeName: "Diagnostic",
      baseLabor: 25,
      requiresPartTier: false,
      deviceTier: "budget",
      isPremium: false,
      partTier: "standard",
      shippingMethod: "ground",
    });

    assert.equal(quote.partCost, 0);
    assert.equal(quote.shipping, 8);
  });
});