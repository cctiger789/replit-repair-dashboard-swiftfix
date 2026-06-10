import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, notificationsTable } from "@workspace/db";
import { sendNotification } from "@workspace/core";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

router.get("/notifications", async (req, res): Promise<void> => {
  const email = req.query.email as string;
  if (!email) throw new ApiError("VALIDATION_ERROR", "email query param required", 400);

  const items = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.customerEmail, email))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  res.json({ data: items });
});

router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [item] = await db.update(notificationsTable).set({ read: true }).where(eq(notificationsTable.id, id)).returning();
  if (!item) throw new ApiError("NOT_FOUND", "Notification not found", 404);
  res.json({ data: item });
});

router.post("/notifications/send", async (req, res): Promise<void> => {
  const schema = z.object({
    customerEmail: z.string().email(),
    orderId: z.number().optional(),
    title: z.string(),
    body: z.string(),
    channel: z.enum(["in_app", "email", "sms"]).default("in_app"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [stored] = await db.insert(notificationsTable).values({
    customerEmail: parsed.data.customerEmail,
    orderId: parsed.data.orderId ?? null,
    title: parsed.data.title,
    body: parsed.data.body,
    channel: parsed.data.channel,
  }).returning();

  await sendNotification(parsed.data);
  res.status(201).json({ data: stored });
});

export default router;