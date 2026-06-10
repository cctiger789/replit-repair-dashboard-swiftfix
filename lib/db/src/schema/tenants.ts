import { pgTable, text, serial, integer, timestamp, index } from "drizzle-orm/pg-core";

export const tenantsTable = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("starter"), // starter | pro | enterprise
  brandingJson: text("branding_json"), // { logoUrl, primaryColor, displayName }
  ownerUserId: integer("owner_user_id"),
  active: integer("active").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("tenants_slug_idx").on(table.slug),
]);

export type Tenant = typeof tenantsTable.$inferSelect;