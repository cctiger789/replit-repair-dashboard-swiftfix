import { eq } from "drizzle-orm";
import { db, ordersTable, slaFlagsTable } from "@workspace/db";
import { checkSLA } from "@workspace/core";

export async function evaluateOrderSLA(orderId: number) {
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) return null;

  // Subscriptions/RepairPass removed - no priority boost available
  const result = checkSLA({
    status: order.status,
    createdAt: order.updatedAt,
    estimatedCompletion: order.estimatedCompletion,
    prioritySlaHours: undefined,
  });

  if (result.flagType) {
    await db.insert(slaFlagsTable).values({
      orderId,
      flagType: result.flagType,
      severity: result.breached ? "critical" : "warning",
      message: result.message ?? "SLA concern detected",
    });
    if (result.breached) {
      await db.update(ordersTable).set({ slaBreached: 1 }).where(eq(ordersTable.id, orderId));
    }
  }

  return result;
}