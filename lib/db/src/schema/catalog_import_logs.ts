import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const catalogImportLogsTable = pgTable("catalog_import_logs", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  rowCount: integer("row_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
  errors: text("errors"), // JSON array
  importedBy: text("imported_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CatalogImportLog = typeof catalogImportLogsTable.$inferSelect;