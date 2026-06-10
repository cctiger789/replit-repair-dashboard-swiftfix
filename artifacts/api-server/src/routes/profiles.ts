import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, customerProfilesTable, messagesTable } from "@workspace/db";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

router.get("/profiles/:email", async (req, res): Promise<void> => {
  const email = req.params.email as string;
  const [profile] = await db.select().from(customerProfilesTable)
    .where(eq(customerProfilesTable.customerEmail, email));
  res.json({ data: profile ?? null });
});

router.put("/profiles/:email", async (req, res): Promise<void> => {
  const email = req.params.email as string;
  const schema = z.object({
    displayName: z.string().optional(),
    savedDevices: z.array(z.object({
      deviceId: z.number(),
      label: z.string(),
      repairTypeId: z.number().optional(),
    })).optional(),
    savedAddresses: z.array(z.object({
      label: z.string(),
      address: z.string(),
      city: z.string(),
      state: z.string(),
      zip: z.string(),
    })).optional(),
    notificationPrefs: z.object({
      email: z.boolean().optional(),
      sms: z.boolean().optional(),
      inApp: z.boolean().optional(),
    }).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const values = {
    customerEmail: email,
    displayName: parsed.data.displayName,
    savedDevices: parsed.data.savedDevices ? JSON.stringify(parsed.data.savedDevices) : undefined,
    savedAddresses: parsed.data.savedAddresses ? JSON.stringify(parsed.data.savedAddresses) : undefined,
    notificationPrefs: parsed.data.notificationPrefs ? JSON.stringify(parsed.data.notificationPrefs) : undefined,
  };

  const [existing] = await db.select().from(customerProfilesTable)
    .where(eq(customerProfilesTable.customerEmail, email));

  if (existing) {
    const [profile] = await db.update(customerProfilesTable)
      .set(values)
      .where(eq(customerProfilesTable.id, existing.id))
      .returning();
    res.json({ data: profile });
    return;
  }

  const [profile] = await db.insert(customerProfilesTable).values(values).returning();
  res.status(201).json({ data: profile });
});

router.get("/messages/:email", async (req, res): Promise<void> => {
  const email = req.params.email as string;
  const msgs = await db.select().from(messagesTable)
    .where(eq(messagesTable.customerEmail, email))
    .orderBy(desc(messagesTable.createdAt));
  res.json({ data: msgs });
});

router.post("/messages", async (req, res): Promise<void> => {
  const schema = z.object({
    customerEmail: z.string().email(),
    orderId: z.number().optional(),
    direction: z.enum(["inbound", "outbound"]),
    body: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [msg] = await db.insert(messagesTable).values(parsed.data).returning();
  res.status(201).json({ data: msg });
});

router.patch("/messages/:id/read", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [msg] = await db.update(messagesTable).set({ read: 1 }).where(eq(messagesTable.id, id)).returning();
  if (!msg) throw new ApiError("NOT_FOUND", "Message not found", 404);
  res.json({ data: msg });
});

export default router;