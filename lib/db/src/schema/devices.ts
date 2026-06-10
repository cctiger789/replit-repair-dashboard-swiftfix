import { pgTable, text, serial, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const devicesTable = pgTable("devices", {
  id: serial("id").primaryKey(),
  brand: text("brand").notNull(), // apple | samsung | google
  series: text("series").notNull(), // iphone | galaxy_s | galaxy_note | galaxy_a | galaxy_z | pixel
  model: text("model").notNull(),
  displayName: text("display_name").notNull(),
  deviceTier: text("device_tier").notNull().default("mainstream"), // premium | mainstream | budget | foldable
  isPremium: boolean("is_premium").notNull().default(false),
});

export const insertDeviceSchema = createInsertSchema(devicesTable).omit({ id: true });
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Device = typeof devicesTable.$inferSelect;
