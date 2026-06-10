export interface SLAInput {
  status: string;
  createdAt: Date;
  estimatedCompletion?: string | null;
  prioritySlaHours?: number;
}

export interface SLAResult {
  breached: boolean;
  hoursElapsed: number;
  hoursRemaining: number | null;
  flagType: "delay" | "breach" | null;
  message: string | null;
}

const STATUS_SLA_HOURS: Record<string, number> = {
  pending: 72,
  received: 24,
  in_queue: 12,
  in_repair: 48,
  quality_check: 8,
  completed: 24,
};

export function checkSLA(input: SLAInput): SLAResult {
  const slaHours = input.prioritySlaHours ?? STATUS_SLA_HOURS[input.status] ?? 48;
  const hoursElapsed = (Date.now() - input.createdAt.getTime()) / (1000 * 60 * 60);
  const hoursRemaining = Math.max(0, slaHours - hoursElapsed);
  const breached = hoursElapsed > slaHours;

  return {
    breached,
    hoursElapsed: Math.round(hoursElapsed * 10) / 10,
    hoursRemaining: breached ? 0 : Math.round(hoursRemaining * 10) / 10,
    flagType: breached ? "breach" : hoursRemaining < slaHours * 0.2 ? "delay" : null,
    message: breached
      ? `SLA breached: ${input.status} exceeded ${slaHours}h limit`
      : hoursRemaining < slaHours * 0.2
        ? `SLA warning: ${Math.round(hoursRemaining)}h remaining for ${input.status}`
        : null,
  };
}