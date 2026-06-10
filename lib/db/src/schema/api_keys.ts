import { pgTable, text, serial, integer, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { tenantsTable } from "./tenants";

export const apiKeysTable = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  keyHash: text("key_hash").notNull().unique(), // store hash only
  name: text("name").notNull(),
  scopes: text("scopes").notNull().default("orders:read,orders:write"), // comma list
  active: boolean("active").notNull().default(true),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("api_keys_tenant_idx").on(table.tenantId),
]);

export type ApiKey = typeof apiKeysTable.$inferSelect;
