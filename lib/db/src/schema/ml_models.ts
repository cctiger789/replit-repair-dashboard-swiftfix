import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";

export const mlModelsTable = pgTable("ml_models", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // issueClassifier | qcScorer | ticketTriage
  version: text("version").notNull(),
  modelType: text("model_type").notNull(), // rules | embedding | vision
  config: text("config"), // JSON
  accuracy: real("accuracy"),
  active: integer("active").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mlPredictionsTable = pgTable("ml_predictions", {
  id: serial("id").primaryKey(),
  modelId: integer("model_id").notNull(),
  modelName: text("model_name").notNull(),
  inputHash: text("input_hash"),
  inputPreview: text("input_preview"),
  outputJson: text("output_json").notNull(),
  confidence: real("confidence"),
  source: text("source").notNull().default("ml"), // ml | rules | fallback
  latencyMs: integer("latency_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MLModel = typeof mlModelsTable.$inferSelect;
export type MLPrediction = typeof mlPredictionsTable.$inferSelect;