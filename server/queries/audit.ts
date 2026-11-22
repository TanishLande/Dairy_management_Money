import { db } from "@/db"
import { auditLogs } from "@/db/schema"
import { desc, eq } from "drizzle-orm"

export interface AuditLogEntry {
  id: string
  action: string
  entity: string
  entityId: string | null
  details: Record<string, unknown> | null
  createdAt: Date
}

export async function getAuditLogs(options?: {
  limit?: number
  action?: string
}): Promise<AuditLogEntry[]> {
  try {
    const limit = options?.limit || 100

    let query = db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entity: auditLogs.entity,
        entityId: auditLogs.entityId,
        details: auditLogs.details,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)

    if (options?.action) {
      query = query.where(eq(auditLogs.action, options.action)) as typeof query
    }

    const rows = await query
    return rows.map((r) => ({
      ...r,
      details: (r.details as Record<string, unknown>) || null,
    }))
  } catch (err) {
    console.error("[getAuditLogs] Query failed:", err)
    return []
  }
}
