import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, mlModelsTable, mlPredictionsTable } from "@workspace/db";
import { mlClassifyIssue, mlScoreQC, mlTriageTicketLLM, mlTriageTicket } from "@workspace/core";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();

async function logPrediction(modelName: string, input: string, output: unknown, confidence: number, source: string, latencyMs: number) {
  const [model] = await db.select().from(mlModelsTable).where(eq(mlModelsTable.name, modelName)).limit(1);
  await db.insert(mlPredictionsTable).values({
    modelId: model?.id ?? 0,
    modelName,
    inputPreview: input.slice(0, 200),
    outputJson: JSON.stringify(output),
    confidence,
    source,
    latencyMs,
  });
}

router.post("/ml/classify", async (req, res): Promise<void> => {
  const schema = z.object({
    description: z.string().min(3),
    deviceBrand: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const start = Date.now();
  const result = await mlClassifyIssue(parsed.data);
  await logPrediction("issueClassifier", parsed.data.description, result, result.confidence, result.fallbackUsed ? "fallback" : "ml", Date.now() - start);
  res.json({ data: result });
});

router.post("/ml/qc-score", requireAdmin, async (req, res): Promise<void> => {
  const schema = z.object({
    orderId: z.number(),
    notes: z.string().optional(),
    imageBase64: z.string().max(5_000_000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const start = Date.now();
  const result = await mlScoreQC(parsed.data);
  await logPrediction("qcScorer", parsed.data.notes ?? "", result, result.aiConfidence, result.fallbackUsed ? "fallback" : "ml", Date.now() - start);
  res.json({ data: result });
});

router.post("/ml/triage", async (req, res): Promise<void> => {
  const schema = z.object({
    subject: z.string(),
    body: z.string(),
    customerEmail: z.string().email(),
    orderId: z.number().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const start = Date.now();
  const result = await mlTriageTicketLLM(parsed.data);
  await logPrediction("ticketTriage", `${parsed.data.subject} ${parsed.data.body}`, result, result.confidence, result.fallbackUsed ? "fallback" : "ml", Date.now() - start);
  res.json({ data: result });
});

router.get("/ml/models", requireAdmin, async (_req, res): Promise<void> => {
  const models = await db.select().from(mlModelsTable);
  res.json({ data: models });
});

router.get("/ml/predictions", requireAdmin, async (req, res): Promise<void> => {
  const limit = Number(req.query.limit ?? 50);
  const predictions = await db.select().from(mlPredictionsTable)
    .orderBy(desc(mlPredictionsTable.createdAt))
    .limit(limit);
  res.json({ data: predictions });
});

export default router;