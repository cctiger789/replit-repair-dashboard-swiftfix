import type { Request, Response, NextFunction } from "express";

const hits = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 120;
const MAX_PER_TENANT = 300; // higher for known tenants

export function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const tenantSlug = (req.headers["x-tenant-slug"] as string) || (req.headers["x-tenant-id"] as string) || "public";
  const key = `${ip}:${tenantSlug}`;
  const now = Date.now();
  const entry = hits.get(key);
  const limit = tenantSlug !== "public" ? MAX_PER_TENANT : MAX_REQUESTS;

  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  entry.count++;
  if (entry.count > limit) {
    res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests", tenant: tenantSlug } });
    return;
  }
  next();
}