import { pgTable, text, serial, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const repairTypesTable = pgTable("repair_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  baseLabor: real("base_labor").notNull(),
  requiresPartTier: boolean("requires_part_tier").notNull().default(true),
});

export const insertRepairTypeSchema = createInsertSchema(repairTypesTable).omit({ id: true });
export type InsertRepairType = z.infer<typeof insertRepairTypeSchema>;
export type RepairType = typeof repairTypesTable.$inferSelect;
