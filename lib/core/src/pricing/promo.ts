export type PromoDiscountType = "percent" | "flat";

export interface PromoCodeInput {
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderTotal?: number;
  maxUses?: number | null;
  usedCount?: number;
  active?: boolean;
  expiresAt?: Date | null;
  loyaltyTier?: string | null;
}

export interface PromoApplyResult {
  valid: boolean;
  discountAmount: number;
  finalTotal: number;
  message: string;
}

export function applyPromoCode(subtotal: number, promo: PromoCodeInput): PromoApplyResult {
  if (!promo.active) {
    return { valid: false, discountAmount: 0, finalTotal: subtotal, message: "Promo code is inactive" };
  }

  if (promo.expiresAt && promo.expiresAt < new Date()) {
    return { valid: false, discountAmount: 0, finalTotal: subtotal, message: "Promo code has expired" };
  }

  if (promo.maxUses != null && (promo.usedCount ?? 0) >= promo.maxUses) {
    return { valid: false, discountAmount: 0, finalTotal: subtotal, message: "Promo code usage limit reached" };
  }

  const minTotal = promo.minOrderTotal ?? 0;
  if (subtotal < minTotal) {
    return { valid: false, discountAmount: 0, finalTotal: subtotal, message: `Minimum order of $${minTotal} required` };
  }

  let discountAmount = 0;
  if (promo.discountType === "percent") {
    discountAmount = Math.round(subtotal * (promo.discountValue / 100) * 100) / 100;
  } else {
    discountAmount = Math.min(promo.discountValue, subtotal);
  }

  const finalTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  return {
    valid: true,
    discountAmount,
    finalTotal,
    message: `Applied ${promo.code}: -$${discountAmount.toFixed(2)}`,
  };
}