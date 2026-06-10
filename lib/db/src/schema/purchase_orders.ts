import { pgTable, text, serial, integer, real, timestamp, index } from "drizzle-orm/pg-core";
import { tenantsTable } from "./tenants";

export const purchaseOrdersTable = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  vendor: text("vendor").notNull(),
  sku: text("sku").notNull(),
  quantity: integer("quantity").notNull(),
  unitCost: real("unit_cost").notNull(),
  status: text("status").notNull().default("draft"), // draft | ordered | received | cancelled
  expectedAt: timestamp("expected_at", { withTimezone: true }),
  receivedAt: timestamp("received_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("po_tenant_idx").on(table.tenantId),
]);

export type PurchaseOrder = typeof purchaseOrdersTable.$inferSelect;
