import { db } from "@/db"
import { auditLogs } from "@/db/schema"

export interface LogAuditParams {
  action: string
  entity: string
  entityId?: string | null
  details?: Record<string, unknown> | null
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      action: params.action,
      entity: params.entity,
      entityId: params.entityId || null,
      details: params.details || null,
    })
  } catch (err) {
    console.error("[logAudit] Failed to write audit log:", err)
  }
}
