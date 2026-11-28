import { Suspense } from "react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { getPendingDuesData } from "@/server/queries/dues"
import { getPendingRemindersPreview } from "@/server/queries/messaging"
import { PendingDuesView } from "@/components/dues/pending-dues-view"

function DuesLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* 4 KPI cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-border/50 bg-card/60 p-4 space-y-2">
            <div className="h-4 w-24 rounded bg-muted/50" />
            <div className="h-7 w-32 rounded bg-muted/70" />
          </div>
        ))}
      </div>

      {/* Table & actions skeleton */}
      <div className="rounded-xl border border-border/50 bg-card/40 p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-9 w-64 rounded bg-muted/60" />
          <div className="h-9 w-36 rounded bg-muted/50" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 w-full rounded bg-muted/30" />
          ))}
        </div>
      </div>
    </div>
  )
}

async function PendingDuesStream() {
  const [payload, reminderPreview] = await Promise.all([
    getPendingDuesData(),
    getPendingRemindersPreview(),
  ])

  return (
    <PendingDuesView
      payload={payload}
      dairyName={reminderPreview.dairyName}
      upiId={reminderPreview.upiId}
      reminderPreview={reminderPreview}
    />
  )
}

export default function PendingDuesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Dues & Receivables"
        description="Track customer credit, ageing overdue balances, risk buckets & payment collections"
        badge={
          <Badge variant="destructive" className="font-semibold text-xs">
            Receivables & Dues
          </Badge>
        }
      />

      <Suspense fallback={<DuesLoadingSkeleton />}>
        <PendingDuesStream />
      </Suspense>
    </div>
  )
}
