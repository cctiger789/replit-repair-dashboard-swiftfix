import { db, auditEventsTable } from "@workspace/db";
import { buildAuditEvent } from "@workspace/core";

export async function logAuditEvent(input: {
  entityType: string;
  entityId: number;
  action: string;
  actor?: string;
  actorRole?: string;
  metadata?: Record<string, unknown>;
}) {
  const event = buildAuditEvent(input);
  await db.insert(auditEventsTable).values({
    entityType: event.entityType,
    entityId: event.entityId,
    action: event.action,
    actor: event.actor,
    actorRole: event.actorRole,
    metadata: event.metadata,
  });
}