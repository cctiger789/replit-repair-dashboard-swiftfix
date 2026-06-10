import { pgTable, text, serial, real, timestamp, integer } from "drizzle-orm/pg-core";

export const priceAuditLogTable = pgTable("price_audit_log", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(), // order | quote | rule
  entityId: integer("entity_id"),
  changeType: text("change_type").notNull(),
  previousValue: real("previous_value"),
  newValue: real("new_value"),
  metadata: text("metadata"), // JSON
  actorId: text("actor_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PriceAuditLog = typeof priceAuditLogTable.$inferSelect;