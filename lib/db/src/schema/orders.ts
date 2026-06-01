import { pgTable, text, serial, real, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  contactPreference: text("contact_preference").notNull().default("text"), // text | phone
  deviceId: integer("device_id").notNull(),
  deviceDisplayName: text("device_display_name").notNull(),
  repairTypeId: integer("repair_type_id").notNull(),
  repairTypeName: text("repair_type_name").notNull(),
  partTier: text("part_tier").notNull(), // oem | premium | standard
  shippingSpeed: text("shipping_speed").notNull(), // overnight | two_day | ground
  status: text("status").notNull().default("pending"), // pending|received|in_queue|in_repair|quality_check|completed|shipped
  partCost: real("part_cost").notNull().default(0),
  laborCost: real("labor_cost").notNull().default(0),
  shippingCost: real("shipping_cost").notNull().default(0),
  totalPrice: real("total_price").notNull(),
  issueDescription: text("issue_description"),
  returnTrackingNumber: text("return_tracking_number"),
  estimatedCompletion: text("estimated_completion"),
  isPaid: boolean("is_paid").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
