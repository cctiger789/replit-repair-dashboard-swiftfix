import { pgTable, text, serial, boolean, timestamp } from "drizzle-orm/pg-core";

export const techniciansTable = pgTable("technicians", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  specialty: text("specialty"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Technician = typeof techniciansTable.$inferSelect;