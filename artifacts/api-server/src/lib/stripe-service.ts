import {
  createStubPaymentIntent, createStubRefund, confirmStubPaymentIntent,
  isPaymentsEnabled,
  type PaymentIntentInput, type PaymentIntentResult, type RefundInput, type RefundResult,
} from "@workspace/core";

let stripeClient: import("stripe").default | null = null;

async function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!stripeClient) {
    const { default: Stripe } = await import("stripe");
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

export async function createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
  const stripe = await getStripe();
  if (stripe && isPaymentsEnabled()) {
    const pi = await stripe.paymentIntents.create({
      amount: Math.round(input.amount * 100),
      currency: input.currency ?? "usd",
      receipt_email: input.customerEmail,
      metadata: input.orderMetadata,
      automatic_payment_methods: { enabled: true },
    });
    return {
      clientSecret: pi.client_secret!,
      paymentIntentId: pi.id,
      amount: input.amount,
      mode: "stripe",
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    };
  }
  return createStubPaymentIntent(input);
}

export async function confirmPaymentIntent(paymentIntentId: string) {
  if (paymentIntentId.startsWith("pi_stub_")) return confirmStubPaymentIntent(paymentIntentId);
  const stripe = await getStripe();
  if (!stripe) return confirmStubPaymentIntent(paymentIntentId);
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  return { status: pi.status, mode: "stripe" as const };
}

export async function processRefund(input: RefundInput): Promise<RefundResult> {
  if (input.paymentIntentId.startsWith("pi_stub_")) return createStubRefund(input);
  const stripe = await getStripe();
  if (!stripe) return createStubRefund(input);
  const refund = await stripe.refunds.create({
    payment_intent: input.paymentIntentId,
    amount: input.amount ? Math.round(input.amount * 100) : undefined,
  });
  return {
    refundId: refund.id,
    amount: (refund.amount ?? 0) / 100,
    status: refund.status ?? "succeeded",
    mode: "stripe",
  };
}

export async function verifyStripeWebhook(payload: string | Buffer, signature: string): Promise<boolean> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!process.env.STRIPE_SECRET_KEY) return false;
  try {
    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    stripe.webhooks.constructEvent(
      typeof payload === "string" ? payload : payload.toString("utf8"),
      signature,
      secret,
    );
    return true;
  } catch {
    return false;
  }
}