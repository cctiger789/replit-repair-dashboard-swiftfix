import { Router, type IRouter } from "express";
import { desc, eq, and } from "drizzle-orm";
import { z } from "zod";
import { db, auditEventsTable } from "@workspace/db";
import { requireAdmin, requireRole } from "../middlewares/admin-auth";

const router: IRouter = Router();
router.use(requireAdmin);

router.get("/audit/events", requireRole("admin", "ops", "viewer"), async (req, res): Promise<void> => {
  const schema = z.object({
    entityType: z.string().optional(),
    entityId: z.coerce.number().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
  });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.entityType && parsed.data.entityId) {
    const events = await db.select().from(auditEventsTable)
      .where(and(
        eq(auditEventsTable.entityType, parsed.data.entityType),
        eq(auditEventsTable.entityId, parsed.data.entityId),
      ))
      .orderBy(desc(auditEventsTable.createdAt))
      .limit(parsed.data.limit);
    res.json({ data: events });
    return;
  }

  const events = await db.select().from(auditEventsTable)
    .orderBy(desc(auditEventsTable.createdAt))
    .limit(parsed.data.limit);
  res.json({ data: events });
});

export default router;