export interface PaymentIntentInput {
  amount: number;
  currency?: string;
  customerEmail: string;
  orderMetadata?: Record<string, string>;
}

export interface PaymentIntentResult {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  mode: "stripe" | "stub";
  publishableKey?: string;
}

export interface RefundInput {
  paymentIntentId: string;
  amount?: number;
  reason?: string;
}

export interface RefundResult {
  refundId: string;
  amount: number;
  status: string;
  mode: "stripe" | "stub";
}

export function isPaymentsEnabled(): boolean {
  return process.env.ENABLE_PAYMENTS === "true" && !!process.env.STRIPE_SECRET_KEY;
}

export function isMlEnabled(): boolean {
  return process.env.ENABLE_ML !== "false";
}

export function createStubPaymentIntent(input: PaymentIntentInput): PaymentIntentResult {
  const stubId = `pi_stub_${Date.now()}`;
  return {
    clientSecret: `${stubId}_secret_stub`,
    paymentIntentId: stubId,
    amount: input.amount,
    mode: "stub",
  };
}

export function confirmStubPaymentIntent(paymentIntentId: string): { status: string; mode: "stub" } {
  if (!paymentIntentId.startsWith("pi_stub_")) {
    return { status: "requires_payment_method", mode: "stub" };
  }
  return { status: "succeeded", mode: "stub" };
}

export function createStubRefund(input: RefundInput): RefundResult {
  return {
    refundId: `re_stub_${Date.now()}`,
    amount: input.amount ?? 0,
    status: "succeeded",
    mode: "stub",
  };
}