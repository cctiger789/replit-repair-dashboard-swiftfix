import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, slaFlagsTable, ordersTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/admin-auth";
import { evaluateOrderSLA } from "../lib/sla-service";

const router: IRouter = Router();
router.use(requireAdmin);

router.get("/sla/flags", async (req, res): Promise<void> => {
  const resolved = req.query.resolved === "true";
  let flags = await db.select().from(slaFlagsTable).orderBy(desc(slaFlagsTable.createdAt));
  if (!resolved) flags = flags.filter((f) => f.resolved === 0);
  res.json({ data: flags });
});

router.post("/sla/check/:orderId", async (req, res): Promise<void> => {
  const orderId = Number(req.params.orderId);
  const result = await evaluateOrderSLA(orderId);
  if (!result) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json({ data: result });
});

router.post("/sla/scan", async (_req, res): Promise<void> => {
  const active = await db.select().from(ordersTable);
  const pending = active.filter((o) => !["completed", "shipped"].includes(o.status));
  const results = [];
  for (const order of pending) {
    const result = await evaluateOrderSLA(order.id);
    if (result?.flagType) results.push({ orderId: order.id, orderNumber: order.orderNumber, ...result });
  }
  res.json({ data: results, meta: { scanned: pending.length, flagged: results.length } });
});

router.patch("/sla/flags/:id/resolve", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [flag] = await db.update(slaFlagsTable).set({ resolved: 1 }).where(eq(slaFlagsTable.id, id)).returning();
  if (!flag) {
    res.status(404).json({ error: "Flag not found" });
    return;
  }
  res.json({ data: flag });
});

export default router;