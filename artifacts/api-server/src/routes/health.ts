import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";

const router: IRouter = Router();
const startTime = Date.now();

router.get("/healthz", async (_req, res) => {
  let dbOk = false;
  try {
    await pool.query("SELECT 1");
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const data = HealthCheckResponse.parse({
    status: dbOk ? "ok" : "degraded",
  });

  res.status(dbOk ? 200 : 503).json({
    ...data,
    uptime: Math.floor((Date.now() - startTime) / 1000),
    database: dbOk ? "connected" : "disconnected",
  });
});

router.get("/metrics", (_req, res) => {
  const mem = process.memoryUsage();
  res.setHeader("Content-Type", "text/plain");
  res.send([
    "# HELP swiftfix_uptime_seconds Process uptime",
    "# TYPE swiftfix_uptime_seconds gauge",
    `swiftfix_uptime_seconds ${Math.floor((Date.now() - startTime) / 1000)}`,
    "# HELP swiftfix_heap_bytes Heap memory usage",
    "# TYPE swiftfix_heap_bytes gauge",
    `swiftfix_heap_bytes ${mem.heapUsed}`,
  ].join("\n"));
});

export default router;