import dotenv from 'dotenv';
import { defineConfig } from "drizzle-kit";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  // Use glob so drizzle-kit reliably discovers all table definitions (devices, orders, repair_types, timeline_events)
  // This fixes "No schema files found" on Windows / ESM setups that had issues with __dirname + exact index.ts barrel.
  schema: "./src/schema/**/*.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});