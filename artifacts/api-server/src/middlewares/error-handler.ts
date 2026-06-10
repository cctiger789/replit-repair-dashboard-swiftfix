import type { Request, Response, NextFunction } from "express";
import { errorResponse } from "../lib/api-error";
import { logger } from "../lib/logger";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const { status, body } = errorResponse(err);
  if (status >= 500) {
    logger.error({ err }, "Unhandled API error");
  }
  res.status(status).json(body);
}