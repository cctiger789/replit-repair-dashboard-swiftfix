export interface WarrantyDecisionInput {
  qcScore: number;
  orderAgeDays: number;
  priorClaimCount: number;
  reason: string;
}

export interface WarrantyDecisionResult {
  approved: boolean;
  decision: "approved" | "denied" | "manual_review";
  confidence: number;
  rationale: string;
}

export function decideWarranty(input: WarrantyDecisionInput): WarrantyDecisionResult {
  if (input.orderAgeDays > 90) {
    return { approved: false, decision: "denied", confidence: 0.95, rationale: "Outside 90-day warranty window" };
  }

  if (input.priorClaimCount >= 2) {
    return { approved: false, decision: "manual_review", confidence: 0.7, rationale: "Multiple prior claims — requires manual review" };
  }

  if (input.qcScore < 70) {
    return { approved: true, decision: "approved", confidence: 0.88, rationale: "Low QC score supports warranty claim validity" };
  }

  const damageKeywords = /drop|water|liquid|physical/i;
  if (damageKeywords.test(input.reason)) {
    return { approved: false, decision: "denied", confidence: 0.8, rationale: "Physical/liquid damage not covered under standard warranty" };
  }

  return { approved: true, decision: "approved", confidence: 0.85, rationale: "Claim within warranty terms" };
}