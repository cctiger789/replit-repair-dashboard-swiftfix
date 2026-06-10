import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const customerProfilesTable = pgTable("customer_profiles", {
  id: serial("id").primaryKey(),
  customerEmail: text("customer_email").notNull().unique(),
  displayName: text("display_name"),
  savedDevices: text("saved_devices"),
  savedAddresses: text("saved_addresses"),
  notificationPrefs: text("notification_prefs"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  customerEmail: text("customer_email").notNull(),
  orderId: integer("order_id"),
  direction: text("direction").notNull(),
  body: text("body").notNull(),
  read: integer("read").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerProfile = typeof customerProfilesTable.$inferSelect;
export type Message = typeof messagesTable.$inferSelect;