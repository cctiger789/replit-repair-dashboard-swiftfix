import { pgTable, text, serial, real, timestamp, integer, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  bulkGroupId: text("bulk_group_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  contactPreference: text("contact_preference").notNull().default("text"),
  deviceId: integer("device_id").notNull(),
  deviceDisplayName: text("device_display_name").notNull(),
  repairTypeId: integer("repair_type_id").notNull(),
  repairTypeName: text("repair_type_name").notNull(),
  partTier: text("part_tier").notNull(),
  shippingSpeed: text("shipping_speed").notNull(),
  status: text("status").notNull().default("pending"),
  tenantId: integer("tenant_id").notNull().default(1),
  locationId: integer("location_id"),
  technicianId: integer("technician_id"),
  slaBreached: integer("sla_breached").notNull().default(0),
  promoCode: text("promo_code"),
  discountAmount: real("discount_amount").notNull().default(0),
  refundAmount: real("refund_amount").notNull().default(0),
  partCost: real("part_cost").notNull().default(0),
  laborCost: real("labor_cost").notNull().default(0),
  shippingCost: real("shipping_cost").notNull().default(0),
  totalPrice: real("total_price").notNull(),
  issueDescription: text("issue_description"),
  shippingAddress: text("shipping_address"),
  returnTrackingNumber: text("return_tracking_number"),
  estimatedCompletion: text("estimated_completion"),
  repairStartedAt: timestamp("repair_started_at", { withTimezone: true }),
  repairCompletedAt: timestamp("repair_completed_at", { withTimezone: true }),
  isPaid: boolean("is_paid").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("orders_status_idx").on(table.status),
  index("orders_customer_email_idx").on(table.customerEmail),
  index("orders_bulk_group_idx").on(table.bulkGroupId),
  index("orders_tenant_idx").on(table.tenantId),
]);

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;