import { pgTable, text, serial, integer, timestamp, index } from "drizzle-orm/pg-core";

export const auditEventsTable = pgTable("audit_events", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  action: text("action").notNull(),
  actor: text("actor"),
  actorRole: text("actor_role"),
  metadata: text("metadata"), // JSON — immutable snapshot
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("audit_entity_idx").on(table.entityType, table.entityId),
  index("audit_created_idx").on(table.createdAt),
]);

export type AuditEvent = typeof auditEventsTable.$inferSelect;