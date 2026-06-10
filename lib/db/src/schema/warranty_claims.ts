import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const warrantyClaimsTable = pgTable("warranty_claims", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  customerEmail: text("customer_email").notNull(),
  reason: text("reason").notNull(),
  description: text("description"),
  photoUrls: text("photo_urls"), // JSON array
  status: text("status").notNull().default("submitted"), // submitted | reviewing | approved | denied
  resolution: text("resolution"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type WarrantyClaim = typeof warrantyClaimsTable.$inferSelect;