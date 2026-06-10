import { Router, type IRouter } from "express";
import { requireAdmin } from "../middlewares/admin-auth";
import { getSLOMetrics } from "../lib/tracing";

const router: IRouter = Router();
router.use(requireAdmin);

router.get("/observability/slo", (_req, res): void => {
  res.json({ data: getSLOMetrics() });
});

router.get("/observability/traces", (_req, res): void => {
  res.json({
    data: {
      enabled: process.env.OTEL_ENABLED === "true",
      service: "swiftfix-api",
      exporter: process.env.OTEL_EXPORTER ?? "console-stub",
      sampleRate: Number(process.env.OTEL_SAMPLE_RATE ?? 0.1),
    },
  });
});

export default router;