import { Router, type IRouter } from "express";
import { z } from "zod";
import { desc, eq, and, sql } from "drizzle-orm";
import { db, techniciansTable, ordersTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();
router.use(requireAdmin);

router.get("/technicians", async (_req, res): Promise<void> => {
  const techs = await db.select().from(techniciansTable);
  res.json({ data: techs });
});

router.post("/technicians", async (req, res): Promise<void> => {
  const schema = z.object({ name: z.string(), email: z.string().email(), specialty: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [tech] = await db.insert(techniciansTable).values(parsed.data).returning();
  res.status(201).json({ data: tech });
});

router.patch("/orders/:id/assign", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({ technicianId: z.number() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [order] = await db.update(ordersTable)
    .set({ technicianId: parsed.data.technicianId, status: "in_repair", repairStartedAt: new Date() })
    .where(eq(ordersTable.id, id))
    .returning();

  if (!order) throw new ApiError("NOT_FOUND", "Order not found", 404);
  res.json({ data: order });
});

router.get("/technicians/queue/:technicianId", async (req, res): Promise<void> => {
  const technicianId = Number(req.params.technicianId);
  const queue = await db.select().from(ordersTable)
    .where(and(
      eq(ordersTable.technicianId, technicianId),
      sql`${ordersTable.status} IN ('in_repair', 'quality_check', 'in_queue')`,
    ))
    .orderBy(desc(ordersTable.createdAt));
  res.json({ data: queue });
});

router.get("/technicians/leaderboard", async (_req, res): Promise<void> => {
  const techs = await db.select().from(techniciansTable);
  const orders = await db.select().from(ordersTable);
  const leaderboard = techs.map((tech) => {
    const assigned = orders.filter((o) => o.technicianId === tech.id);
    const completed = assigned.filter((o) => ["completed", "shipped"].includes(o.status));
    const active = assigned.filter((o) => ["in_repair", "quality_check"].includes(o.status));
    return {
      ...tech,
      completedCount: completed.length,
      activeCount: active.length,
      dailyTarget: 8,
      progress: Math.min(100, Math.round((completed.length / 8) * 100)),
    };
  }).sort((a, b) => b.completedCount - a.completedCount);

  res.json({ data: leaderboard });
});

export default router;