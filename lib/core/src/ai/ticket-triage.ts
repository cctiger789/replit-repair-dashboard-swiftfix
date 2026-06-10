export interface TriageInput {
  subject: string;
  body: string;
  customerEmail: string;
  orderId?: number;
}

export interface TriageResult {
  priority: "low" | "normal" | "high" | "urgent";
  suggestedAssignee: string | null;
  category: string;
  confidence: number;
}

const URGENT = /urgent|asap|emergency|lost|stolen|not\s*working/i;
const HIGH = /refund|angry|broken\s*again|warranty|delay|late/i;
const BILLING = /charge|payment|billing|invoice/i;

export function triageTicket(input: TriageInput): TriageResult {
  const text = `${input.subject} ${input.body}`;

  if (URGENT.test(text)) {
    return { priority: "urgent", suggestedAssignee: "support-lead", category: "escalation", confidence: 0.9 };
  }
  if (HIGH.test(text)) {
    return { priority: "high", suggestedAssignee: "support-tier2", category: "complaint", confidence: 0.85 };
  }
  if (BILLING.test(text)) {
    return { priority: "normal", suggestedAssignee: "billing", category: "billing", confidence: 0.8 };
  }
  if (input.orderId) {
    return { priority: "normal", suggestedAssignee: "ops", category: "order_inquiry", confidence: 0.75 };
  }
  return { priority: "low", suggestedAssignee: null, category: "general", confidence: 0.7 };
}