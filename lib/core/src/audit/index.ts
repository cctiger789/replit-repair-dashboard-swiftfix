export interface AuditEventInput {
  entityType: string;
  entityId: number;
  action: string;
  actor?: string;
  actorRole?: string;
  metadata?: Record<string, unknown>;
}

export function buildAuditEvent(input: AuditEventInput) {
  return {
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    actor: input.actor ?? "system",
    actorRole: input.actorRole ?? "system",
    metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    createdAt: new Date().toISOString(),
  };
}