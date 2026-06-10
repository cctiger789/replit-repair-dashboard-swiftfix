import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, warrantyClaimsTable, ordersTable, qcScoresTable } from "@workspace/db";
import { decideWarranty } from "@workspace/core";
import { logAuditEvent } from "../lib/audit-logger";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 2 * 1024 * 1024;

const router: IRouter = Router();

const createSchema = z.object({
  orderId: z.number(),
  customerEmail: z.string().email(),
  reason: z.string().min(1),
  description: z.string().optional(),
  photoUrls: z.array(z.string().url()).max(5).optional(),
});

router.post("/warranty/claims", async (req, res): Promise<void> => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  if (parsed.data.photoUrls) {
    for (const url of parsed.data.photoUrls) {
      if (url.length > MAX_PHOTO_SIZE) {
        throw new ApiError("VALIDATION_ERROR", "Photo URL reference too large", 400);
      }
    }
  }

  const [orderRow] = await db.select().from(ordersTable).where(eq(ordersTable.id, parsed.data.orderId));
  const orderAgeDays = orderRow ? Math.floor((Date.now() - orderRow.createdAt.getTime()) / 86400000) : 0;
  const priorClaims = (await db.select().from(warrantyClaimsTable))
    .filter((c) => c.orderId === parsed.data.orderId).length;
  const qcScores = orderRow
    ? await db.select().from(qcScoresTable).where(eq(qcScoresTable.orderId, orderRow.id))
    : [];
  const qcScore = qcScores[0]?.score ?? 85;

  const decision = decideWarranty({
    qcScore,
    orderAgeDays,
    priorClaimCount: priorClaims,
    reason: parsed.data.reason,
  });

  const [claim] = await db.insert(warrantyClaimsTable).values({
    ...parsed.data,
    photoUrls: parsed.data.photoUrls ? JSON.stringify(parsed.data.photoUrls) : null,
    status: decision.decision === "approved" ? "approved" : decision.decision === "denied" ? "denied" : "reviewing",
    resolution: decision.rationale,
  }).returning();

  await logAuditEvent({
    entityType: "warranty_claim",
    entityId: claim.id,
    action: `auto_${decision.decision}`,
    actor: "ai-engine",
    metadata: { decision },
  });

  res.status(201).json({ data: claim, meta: { decision } });
});

router.get("/warranty/claims", requireAdmin, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  let claims = await db.select().from(warrantyClaimsTable).orderBy(desc(warrantyClaimsTable.createdAt));
  if (status) claims = claims.filter((c) => c.status === status);
  res.json({ data: claims });
});

router.patch("/warranty/claims/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(["submitted", "reviewing", "approved", "denied"]).optional(),
    resolution: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const [claim] = await db.update(warrantyClaimsTable).set(parsed.data).where(eq(warrantyClaimsTable.id, id)).returning();
  if (!claim) throw new ApiError("NOT_FOUND", "Claim not found", 404);
  res.json({ data: claim });
});

export { ALLOWED_MIME };
export default router;