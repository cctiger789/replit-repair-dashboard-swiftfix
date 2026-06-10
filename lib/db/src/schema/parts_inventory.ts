import { pgTable, text, serial, real, integer, timestamp } from "drizzle-orm/pg-core";

export const partsInventoryTable = pgTable("parts_inventory", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  sku: text("sku").notNull(),
  name: text("name").notNull(),
  repairKey: text("repair_key").notNull(),
  partTier: text("part_tier").notNull(),
  quantityOnHand: integer("quantity_on_hand").notNull().default(0),
  reorderThreshold: integer("reorder_threshold").notNull().default(5),
  unitCost: real("unit_cost").notNull(),
  supplier: text("supplier"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type PartsInventory = typeof partsInventoryTable.$inferSelect;