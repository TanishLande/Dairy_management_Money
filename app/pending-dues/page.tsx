import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { getPendingDuesData } from "@/server/queries/dues"
import { getPendingRemindersPreview } from "@/server/queries/messaging"
import { PendingDuesView } from "@/components/dues/pending-dues-view"
import { formatINR } from "@/lib/money"

export default async function PendingDuesPage() {
  const [payload, reminderPreview] = await Promise.all([
    getPendingDuesData(),
    getPendingRemindersPreview(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Dues & Receivables"
        description="Track customer credit, ageing overdue balances, risk buckets & payment collections"
        badge={
          <Badge variant="destructive" className="font-semibold text-xs">
            {formatINR(payload.kpis.totalPending)} Outstanding
          </Badge>
        }
      />

      <PendingDuesView
        payload={payload}
        dairyName={reminderPreview.dairyName}
        upiId={reminderPreview.upiId}
        reminderPreview={reminderPreview}
      />
    </div>
  )
}
