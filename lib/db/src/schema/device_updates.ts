import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const deviceUpdatesTable = pgTable("device_updates", {
  id: serial("id").primaryKey(),
  deviceId: integer("device_id").notNull(),
  version: integer("version").notNull().default(1),
  changeType: text("change_type").notNull(), // created | updated | deprecated
  changes: text("changes"), // JSON diff
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DeviceUpdate = typeof deviceUpdatesTable.$inferSelect;