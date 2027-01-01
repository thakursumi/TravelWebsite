import { db } from './db';

export interface AuditActor {
  id: number | null;
  email: string | null;
}

export function recordAudit(
  actor: AuditActor,
  action: string,
  entityType: string,
  entityId: string | number | null,
  metadata: Record<string, unknown> = {},
  requestId?: string,
) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_email, action, entity_type, entity_id, metadata_json, request_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      actor.id,
      actor.email,
      action,
      entityType,
      entityId !== null ? String(entityId) : null,
      JSON.stringify(metadata),
      requestId || null,
    );
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', context: 'audit_log_write', message: error instanceof Error ? error.message : 'failed' }));
  }
}
