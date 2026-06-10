import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyPromoCode } from "./promo";

describe("applyPromoCode", () => {
  it("applies percent discount", () => {
    const result = applyPromoCode(100, {
      code: "TEST10",
      discountType: "percent",
      discountValue: 10,
      active: true,
    });
    assert.equal(result.valid, true);
    assert.equal(result.discountAmount, 10);
    assert.equal(result.finalTotal, 90);
  });

  it("rejects expired promo", () => {
    const result = applyPromoCode(100, {
      code: "OLD",
      discountType: "flat",
      discountValue: 5,
      active: true,
      expiresAt: new Date("2020-01-01"),
    });
    assert.equal(result.valid, false);
  });
});