export type JobName = "ml-batch-predictions" | "refund-processing" | "sla_scan";

interface QueuedJob {
  name: JobName;
  data: Record<string, unknown>;
  scheduledAt: number;
}

const queue: QueuedJob[] = [];
let workerStarted = false;

export function enqueueJob(name: JobName, data: Record<string, unknown> = {}, delayMs = 0) {
  queue.push({ name, data, scheduledAt: Date.now() + delayMs });
}

export function getJobQueueStatus() {
  return { pending: queue.length, jobs: queue.map((j) => ({ name: j.name, scheduledAt: j.scheduledAt })) };
}

type JobHandler = (data: Record<string, unknown>) => Promise<void>;

const handlers = new Map<JobName, JobHandler>();

export function registerJobHandler(name: JobName, handler: JobHandler) {
  handlers.set(name, handler);
}

export function startJobWorker(intervalMs = 30_000) {
  if (workerStarted) return;
  workerStarted = true;
  setInterval(async () => {
    const now = Date.now();
    const due = queue.filter((j) => j.scheduledAt <= now);
    for (const job of due) {
      const idx = queue.indexOf(job);
      if (idx >= 0) queue.splice(idx, 1);
      const handler = handlers.get(job.name);
      if (handler) {
        handler(job.data).catch((err) => console.error(`[job:${job.name}]`, err));
      }
    }
  }, intervalMs);
}