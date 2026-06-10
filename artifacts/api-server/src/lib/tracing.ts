const requestCounts = { total: 0, errors: 0 };
const latencies: number[] = [];

export function recordRequest(durationMs: number, isError: boolean) {
  requestCounts.total++;
  if (isError) requestCounts.errors++;
  latencies.push(durationMs);
  if (latencies.length > 1000) latencies.shift();
}

export function getSLOMetrics() {
  const sorted = [...latencies].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
  const p99 = sorted[Math.floor(sorted.length * 0.99)] ?? 0;
  const errorRate = requestCounts.total > 0 ? requestCounts.errors / requestCounts.total : 0;
  const sloTarget = 0.01;
  const errorBudget = Math.max(0, sloTarget - errorRate);

  return {
    requests: requestCounts.total,
    errorRate: Math.round(errorRate * 10000) / 100,
    latencyP50Ms: Math.round(p50),
    latencyP99Ms: Math.round(p99),
    sloTargetPercent: sloTarget * 100,
    errorBudgetPercent: Math.round(errorBudget * 10000) / 100,
    status: errorRate <= sloTarget ? "healthy" : "degraded",
  };
}

export function initTracing() {
  if (process.env.OTEL_ENABLED === "true") {
    // In full Phase 5: import { NodeSDK } from '@opentelemetry/sdk-node' etc. and start with exporter (console/otlp/jaeger).
    // We keep zero-dep graceful stub here; platform can swap.
    console.log("[otel] Tracing stub initialized — exporter:", process.env.OTEL_EXPORTER ?? "console-stub");
  }
}

// Lightweight manual span for key flows (payments, orders, ai). Upgrade to real tracer in prod.
export function withSpan<T>(name: string, fn: () => T | Promise<T>, attrs: Record<string, string | number> = {}): T | Promise<T> {
  const start = Date.now();
  const run = () => {
    try {
      const res = fn();
      if (res instanceof Promise) {
        return res.finally(() => {
          const dur = Date.now() - start;
          if (process.env.OTEL_ENABLED === "true") console.log(`[span] ${name} ${dur}ms`, attrs);
        });
      }
      const dur = Date.now() - start;
      if (process.env.OTEL_ENABLED === "true") console.log(`[span] ${name} ${dur}ms`, attrs);
      return res;
    } catch (e) {
      if (process.env.OTEL_ENABLED === "true") console.error(`[span:error] ${name}`, e);
      throw e;
    }
  };
  return run();
}