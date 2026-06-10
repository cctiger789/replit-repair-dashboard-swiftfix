import { pgTable, text, serial, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pricingRulesTable = pgTable("pricing_rules", {
  id: serial("id").primaryKey(),
  ruleKey: text("rule_key").notNull().unique(),
  ruleType: text("rule_type").notNull(),
  deviceTier: text("device_tier"),
  repairKey: text("repair_key"),
  partTier: text("part_tier"),
  value: real("value").notNull(),
  description: text("description"),
});

export const insertPricingRuleSchema = createInsertSchema(pricingRulesTable).omit({ id: true });
export type InsertPricingRule = z.infer<typeof insertPricingRuleSchema>;
export type PricingRule = typeof pricingRulesTable.$inferSelect;