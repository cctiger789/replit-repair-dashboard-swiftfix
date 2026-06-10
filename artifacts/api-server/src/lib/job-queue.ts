import { evaluateOrderSLA } from "./sla-service";
import { db, ordersTable } from "@workspace/db";
import { forecastInventory, generateReorderCsv } from "@workspace/core";
import { partsInventoryTable } from "@workspace/db";

type JobType = "sla_scan" | "inventory_forecast";

interface Job {
  id: string;
  type: JobType;
  scheduledAt: number;
}

const queue: Job[] = [];
let intervalHandle: ReturnType<typeof setInterval> | null = null;

async function runJob(job: Job) {
  switch (job.type) {
    case "sla_scan": {
      const orders = await db.select().from(ordersTable);
      const active = orders.filter((o) => !["completed", "shipped"].includes(o.status));
      for (const order of active) await evaluateOrderSLA(order.id);
      break;
    }
    case "inventory_forecast": {
      const items = await db.select().from(partsInventoryTable);
      const usageHistory = items.map((i) => ({ repairKey: i.repairKey, count: Math.max(1, 30 - i.quantityOnHand) }));
      const forecast = forecastInventory(items, usageHistory);
      const csv = generateReorderCsv(forecast);
      if (process.env.REORDER_EMAIL_STUB) {
        console.log(`[jobs] Reorder CSV generated (${csv.split("\n").length - 1} lines) — email stub to ${process.env.REORDER_EMAIL_STUB}`);
      }
      break;
    }
  }
}

function processQueue() {
  const now = Date.now();
  const due = queue.filter((j) => j.scheduledAt <= now);
  for (const job of due) {
    const idx = queue.indexOf(job);
    if (idx >= 0) queue.splice(idx, 1);
    runJob(job).catch((err) => console.error(`[jobs] ${job.type} failed:`, err));
  }
}

export function enqueueJob(type: JobType, delayMs = 0) {
  queue.push({ id: `${type}-${Date.now()}`, type, scheduledAt: Date.now() + delayMs });
}

export function initJobQueue() {
  if (intervalHandle) return;
  enqueueJob("sla_scan", 60_000);
  enqueueJob("inventory_forecast", 120_000);
  intervalHandle = setInterval(processQueue, 30_000);
  console.log("[jobs] Background job queue started (in-process stub)");
}

export function getQueueStatus() {
  return { pending: queue.length, jobs: queue.map((j) => ({ type: j.type, scheduledAt: j.scheduledAt })) };
}