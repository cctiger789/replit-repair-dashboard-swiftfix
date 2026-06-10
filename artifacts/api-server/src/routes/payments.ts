import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, paymentsTable, ordersTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/admin-auth";
import { tenantMiddleware, type RequestWithTenant } from "../middlewares/tenant";
import { ApiError } from "../lib/api-error";
import { createPaymentIntent, confirmPaymentIntent, processRefund } from "../lib/stripe-service";
import { logAuditEvent } from "../lib/audit-logger";
import { enqueueJob } from "@workspace/core";

const router: IRouter = Router();
router.use(tenantMiddleware());

router.post("/payments/create-intent", async (req: RequestWithTenant, res): Promise<void> => {
  const schema = z.object({
    amount: z.number().positive(),
    customerEmail: z.string().email(),
    orderMetadata: z.record(z.string()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const tenantId = req.tenant?.tenantId ?? 1;
  const result = await createPaymentIntent({
    amount: parsed.data.amount,
    customerEmail: parsed.data.customerEmail,
    orderMetadata: parsed.data.orderMetadata,
  });

  const [payment] = await db.insert(paymentsTable).values({
    tenantId,
    stripePaymentIntentId: result.paymentIntentId,
    amount: result.amount,
    status: "pending",
    metadata: JSON.stringify(parsed.data.orderMetadata ?? {}),
  }).returning();

  res.json({ data: { ...result, paymentId: payment.id } });
});

router.post("/payments/confirm", async (req, res): Promise<void> => {
  const schema = z.object({
    paymentIntentId: z.string(),
    orderId: z.number().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const result = await confirmPaymentIntent(parsed.data.paymentIntentId);
  const status = result.status === "succeeded" ? "succeeded" : "pending";

  await db.update(paymentsTable)
    .set({ status, orderId: parsed.data.orderId })
    .where(eq(paymentsTable.stripePaymentIntentId, parsed.data.paymentIntentId));

  if (parsed.data.orderId && status === "succeeded") {
    await db.update(ordersTable).set({ isPaid: true }).where(eq(ordersTable.id, parsed.data.orderId));
  }

  res.json({ data: result });
});

router.get("/payments", requireAdmin, async (req: RequestWithTenant, res): Promise<void> => {
  const tenantId = req.tenant?.tenantId ?? 1;
  const payments = await db.select().from(paymentsTable)
    .where(eq(paymentsTable.tenantId, tenantId))
    .orderBy(desc(paymentsTable.createdAt));
  res.json({ data: payments });
});

router.post("/payments/:id/refund", requireAdmin, async (req: RequestWithTenant, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({ amount: z.number().positive().optional(), reason: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, id));
  if (!payment?.stripePaymentIntentId) throw new ApiError("NOT_FOUND", "Payment not found", 404);

  const refund = await processRefund({
    paymentIntentId: payment.stripePaymentIntentId,
    amount: parsed.data.amount,
    reason: parsed.data.reason,
  });

  const newRefundTotal = payment.refundAmount + refund.amount;
  const newStatus = newRefundTotal >= payment.amount ? "refunded" : "partial_refund";

  const [updated] = await db.update(paymentsTable)
    .set({ refundAmount: newRefundTotal, status: newStatus })
    .where(eq(paymentsTable.id, id))
    .returning();

  if (payment.orderId) {
    enqueueJob("refund-processing", { orderId: payment.orderId, amount: refund.amount });
    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, payment.orderId));
    if (order) {
      await db.update(ordersTable)
        .set({ refundAmount: (order.refundAmount ?? 0) + refund.amount })
        .where(eq(ordersTable.id, payment.orderId));
    }
  }

  await logAuditEvent({
    entityType: "payment",
    entityId: id,
    action: "refund",
    actor: "admin",
    metadata: { refund, reason: parsed.data.reason },
  });

  res.json({ data: { payment: updated, refund } });
});

export default router;