import { pgTable, text, serial, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { tenantsTable } from "./tenants";

export const TENANT_ROLES = ["OWNER", "ADMIN", "TECH", "OPS", "SUPPORT"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

export const tenantUsersTable = pgTable("tenant_users", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // OWNER | ADMIN | TECH | OPS | SUPPORT
  passwordHash: text("password_hash"),
  active: integer("active").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("tenant_users_tenant_email_idx").on(table.tenantId, table.email),
]);

export type TenantUser = typeof tenantUsersTable.$inferSelect;