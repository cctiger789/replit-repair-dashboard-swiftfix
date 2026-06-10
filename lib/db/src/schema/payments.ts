import { pgTable, text, serial, integer, real, timestamp, index } from "drizzle-orm/pg-core";
import { tenantsTable } from "./tenants";

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id"),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeCustomerId: text("stripe_customer_id"),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("usd"),
  status: text("status").notNull().default("pending"), // pending | succeeded | failed | refunded | partial_refund
  refundAmount: real("refund_amount").notNull().default(0),
  metadata: text("metadata"), // JSON
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("payments_tenant_idx").on(table.tenantId),
  index("payments_order_idx").on(table.orderId),
  index("payments_stripe_pi_idx").on(table.stripePaymentIntentId),
]);

export type Payment = typeof paymentsTable.$inferSelect;