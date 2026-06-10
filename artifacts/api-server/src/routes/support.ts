import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, supportTicketsTable } from "@workspace/db";
import { triageTicket } from "@workspace/core";
import { logAuditEvent } from "../lib/audit-logger";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

const createSchema = z.object({
  orderId: z.number().optional(),
  customerEmail: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
});

router.post("/support/tickets", async (req, res): Promise<void> => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const triage = triageTicket(parsed.data);
  const priority = triage.priority === "urgent" ? "high" : triage.priority;

  const [ticket] = await db.insert(supportTicketsTable).values({
    ...parsed.data,
    priority: priority as "low" | "normal" | "high",
    assignedTo: triage.suggestedAssignee,
  }).returning();

  await logAuditEvent({
    entityType: "support_ticket",
    entityId: ticket.id,
    action: "created",
    actor: parsed.data.customerEmail,
    metadata: { triage },
  });

  res.status(201).json({ data: ticket, meta: { triage } });
});

router.get("/support/tickets", requireAdmin, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  let tickets = await db.select().from(supportTicketsTable).orderBy(desc(supportTicketsTable.createdAt));
  if (status) tickets = tickets.filter((t) => t.status === status);
  res.json({ data: tickets });
});

router.patch("/support/tickets/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
    assignedTo: z.string().optional(),
    priority: z.enum(["low", "normal", "high"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [ticket] = await db.update(supportTicketsTable).set(parsed.data).where(eq(supportTicketsTable.id, id)).returning();
  if (!ticket) throw new ApiError("NOT_FOUND", "Ticket not found", 404);
  res.json({ data: ticket });
});

export default router;