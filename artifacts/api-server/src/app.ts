import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { requestId } from "./middlewares/request-id";
import { rateLimit } from "./middlewares/rate-limit";
import { errorHandler } from "./middlewares/error-handler";
import { initQuoteCache } from "@workspace/core";
import { initTracing, recordRequest } from "./lib/tracing";
import { initJobQueue } from "./lib/job-queue";

const app: Express = express();

initQuoteCache(process.env.REDIS_URL).catch(() => {});
initTracing();
initJobQueue();

app.use(requestId);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(rateLimit);
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
app.use(cors());
app.use("/api/webhooks/stripe", express.raw({ type: "application/json" }), (req: Request, _res: Response, next: NextFunction) => {
  (req as Request & { rawBody?: Buffer }).rawBody = req.body as Buffer;
  try {
    req.body = JSON.parse((req.body as Buffer).toString("utf8"));
  } catch { /* keep raw */ }
  next();
});
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", (req, res, next) => {
  const start = Date.now();
  res.on("finish", () => recordRequest(Date.now() - start, res.statusCode >= 500));
  next();
});
app.use("/api", router);
app.use(errorHandler);

export default app;