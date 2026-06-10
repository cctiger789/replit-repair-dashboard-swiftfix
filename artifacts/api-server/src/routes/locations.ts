import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, locationsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

router.get("/locations", async (_req, res): Promise<void> => {
  const locations = await db.select().from(locationsTable).where(eq(locationsTable.active, true));
  res.json({ data: locations });
});

router.post("/locations", requireAdmin, async (req, res): Promise<void> => {
  const schema = z.object({
    code: z.string().min(2),
    name: z.string(),
    address: z.string(),
    city: z.string(),
    state: z.string(),
    zip: z.string(),
    isPrimary: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [location] = await db.insert(locationsTable).values(parsed.data).returning();
  res.status(201).json({ data: location });
});

export default router;