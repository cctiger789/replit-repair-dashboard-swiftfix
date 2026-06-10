import { Router, type IRouter } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, qcScoresTable, ordersTable } from "@workspace/db";
import { classifyIssue, analyzeQC } from "@workspace/core";
import { logAuditEvent } from "../lib/audit-logger";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

const classifySchema = z.object({
  description: z.string().min(3),
  deviceBrand: z.string().optional(),
  photoHint: z.string().optional(),
});

const qcSchema = z.object({
  orderId: z.number(),
  notes: z.string().optional(),
  imageBase64: z.string().max(5_000_000).optional(),
});

router.post("/ai/classify", async (req, res): Promise<void> => {
  const parsed = classifySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);
  }
  const result = await classifyIssue(parsed.data);
  res.json({ data: result });
});

router.post("/ai/qc-score", requireAdmin, async (req, res): Promise<void> => {
  const parsed = qcSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, parsed.data.orderId));
  const result = await analyzeQC({
    ...parsed.data,
    repairTypeName: order?.repairTypeName,
  });

  const photoUrls = parsed.data.imageBase64 ? [parsed.data.imageBase64.slice(0, 200)] : [];
  const [record] = await db.insert(qcScoresTable).values({
    orderId: parsed.data.orderId,
    score: result.score,
    passed: result.passed ? 1 : 0,
    defects: JSON.stringify(result.defects),
    photoUrls: photoUrls.length ? JSON.stringify(photoUrls) : null,
    decision: result.decision,
    aiConfidence: result.aiConfidence,
    notes: parsed.data.notes ?? null,
    scoredBy: "ai-engine",
  }).returning();

  await logAuditEvent({
    entityType: "order",
    entityId: parsed.data.orderId,
    action: "qc_scored",
    actor: "admin",
    metadata: { score: result.score, decision: result.decision },
  });

  res.json({ data: { ...result, record } });
});

router.get("/ai/qc-score/:orderId", requireAdmin, async (req, res): Promise<void> => {
  const orderId = Number(req.params.orderId);
  const scores = await db.select().from(qcScoresTable).where(eq(qcScoresTable.orderId, orderId));
  res.json({ data: scores });
});

export default router;