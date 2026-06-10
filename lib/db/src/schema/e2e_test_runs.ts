import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const e2eTestRunsTable = pgTable("e2e_test_runs", {
  id: serial("id").primaryKey(),
  suite: text("suite").notNull(),
  status: text("status").notNull(), // passed | failed
  testsRun: integer("tests_run").notNull().default(0),
  testsFailed: integer("tests_failed").notNull().default(0),
  durationMs: integer("duration_ms"),
  ciRunId: text("ci_run_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type E2ETestRun = typeof e2eTestRunsTable.$inferSelect;