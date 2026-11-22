import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { getAuditLogs } from "@/server/queries/audit"
import { AuditLogsTable } from "@/components/settings/audit-logs-table"

export const dynamic = "force-dynamic"

export default async function AuditLogPage() {
  const logs = await getAuditLogs({ limit: 150 })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Immutable system log tracking all sensitive actions: month close/reopen, payment modifications, customer deactivations, settings changes"
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary gap-1">
            <ShieldCheck className="size-3" />
            <span>Audit Trail</span>
          </Badge>
        }
        actions={
          <Button asChild variant="outline" size="sm" className="gap-1.5 shadow-xs">
            <Link href="/settings">
              <ArrowLeft className="size-3.5" />
              <span>Back to Settings</span>
            </Link>
          </Button>
        }
      />

      <AuditLogsTable logs={logs} />
    </div>
  )
}
