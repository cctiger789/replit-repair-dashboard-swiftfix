import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, paymentsTable } from "@workspace/db";
import { verifyStripeWebhook } from "../lib/stripe-service";
import { logAuditEvent } from "../lib/audit-logger";

const router: IRouter = Router();

router.post("/webhooks/stripe", async (req, res): Promise<void> => {
  const signature = req.headers["stripe-signature"] as string;
  const rawBody = (req as { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body));

  if (!(await verifyStripeWebhook(rawBody, signature ?? ""))) {
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  let event: any;
  try {
    const stripe = new (await import("stripe")).default(process.env.STRIPE_SECRET_KEY || "");
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature || "",
      process.env.STRIPE_WEBHOOK_SECRET || "",
    );
  } catch (err) {
    // fallback parse if no secret (dev)
    event = typeof req.body === "object" ? req.body : JSON.parse(rawBody.toString());
  }
  const type = event.type as string;

  switch (type) {
    case "payment_intent.succeeded": {
      const pi = event.data?.object;
      if (pi?.id) {
        await db.update(paymentsTable)
          .set({ status: "succeeded" })
          .where(eq(paymentsTable.stripePaymentIntentId, pi.id));
        await logAuditEvent({ entityType: "payment", entityId: 0, action: "stripe_succeeded", metadata: { piId: pi.id } });
      }
      break;
    }
    default:
      break;
  }

  res.json({ received: true });
});

export default router;