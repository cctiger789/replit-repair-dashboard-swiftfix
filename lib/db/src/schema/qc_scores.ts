import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";

export const qcScoresTable = pgTable("qc_scores", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  warrantyClaimId: integer("warranty_claim_id"),
  score: real("score").notNull(),
  passed: integer("passed").notNull().default(0), // 0 | 1
  defects: text("defects"), // JSON array
  photoUrls: text("photo_urls"), // JSON array
  decision: text("decision"), // pass | fail | review
  aiConfidence: real("ai_confidence"),
  notes: text("notes"),
  scoredBy: text("scored_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type QCScore = typeof qcScoresTable.$inferSelect;