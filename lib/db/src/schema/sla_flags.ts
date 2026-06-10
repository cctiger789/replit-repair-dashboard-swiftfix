import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const slaFlagsTable = pgTable("sla_flags", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  flagType: text("flag_type").notNull(), // delay | breach | escalation
  severity: text("severity").notNull().default("warning"),
  message: text("message").notNull(),
  resolved: integer("resolved").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SLAFlag = typeof slaFlagsTable.$inferSelect;