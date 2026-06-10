import { Router, type IRouter } from "express";
import { z } from "zod";
import { db, devicesTable, catalogImportLogsTable, deviceUpdatesTable } from "@workspace/db";
import { parseCsvContent, validateDeviceCsv } from "@workspace/core";
import { requireAdmin } from "../middlewares/admin-auth";
import { ApiError } from "../lib/api-error";

const router: IRouter = Router();
router.use(requireAdmin);

router.post("/admin/catalog/import", async (req, res): Promise<void> => {
  const schema = z.object({ csv: z.string(), filename: z.string().default("import.csv"), importedBy: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new ApiError("VALIDATION_ERROR", parsed.error.message, 400);

  const rows = parseCsvContent(parsed.data.csv);
  const { valid, errors } = validateDeviceCsv(rows);

  if (valid.length > 0) {
    await db.insert(devicesTable).values(valid);
  }

  const [log] = await db.insert(catalogImportLogsTable).values({
    filename: parsed.data.filename,
    rowCount: rows.length,
    successCount: valid.length,
    errorCount: errors.length,
    errors: errors.length > 0 ? JSON.stringify(errors) : null,
    importedBy: parsed.data.importedBy ?? null,
  }).returning();

  res.json({ data: { imported: valid.length, errors, log } });
});

router.get("/admin/catalog/import-logs", async (_req, res): Promise<void> => {
  const logs = await db.select().from(catalogImportLogsTable);
  res.json({ data: logs });
});

router.get("/admin/catalog/device-updates", async (_req, res): Promise<void> => {
  const updates = await db.select().from(deviceUpdatesTable);
  res.json({ data: updates });
});

export default router;