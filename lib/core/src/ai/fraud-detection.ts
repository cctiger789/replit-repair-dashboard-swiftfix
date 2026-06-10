export interface FraudCheckInput {
  customerEmail: string;
  promoCode?: string;
  refundAmount?: number;
  recentOrderCount: number;
  recentRefundTotal: number;
  recentPromoUses: number;
}

export interface FraudCheckResult {
  riskScore: number; // 0-100
  flagged: boolean;
  reasons: string[];
}

export function detectFraud(input: FraudCheckInput): FraudCheckResult {
  const reasons: string[] = [];
  let riskScore = 0;

  if (input.recentOrderCount > 5) {
    riskScore += 25;
    reasons.push("High order velocity (5+ in 24h)");
  }
  if (input.recentRefundTotal > 200) {
    riskScore += 30;
    reasons.push("Elevated refund volume");
  }
  if (input.recentPromoUses > 3) {
    riskScore += 20;
    reasons.push("Multiple promo code uses");
  }
  if (input.promoCode && /TEST|FREE|100/i.test(input.promoCode)) {
    riskScore += 15;
    reasons.push("Suspicious promo code pattern");
  }
  const disposableDomains = ["mailinator.com", "tempmail.com", "guerrillamail.com"];
  if (disposableDomains.some((d) => input.customerEmail.endsWith(d))) {
    riskScore += 35;
    reasons.push("Disposable email domain");
  }

  return { riskScore: Math.min(riskScore, 100), flagged: riskScore >= 50, reasons };
}