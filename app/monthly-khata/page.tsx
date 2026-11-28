import { Suspense } from "react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { monthKeyIST } from "@/lib/dates"
import { getMonthKhataData } from "@/server/queries/khata"
import { MonthlyKhataView } from "@/components/khata/monthly-khata-view"

interface MonthlyKhataPageProps {
  searchParams: Promise<{
    month?: string
  }>
}

function KhataLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Banner Skeleton */}
      <div className="h-20 rounded-xl border border-primary/20 bg-primary/5 p-4" />

      {/* Month Selector & Controls Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-border/50 bg-card/60">
        <div className="h-9 w-44 rounded bg-muted/60" />
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded bg-muted/50" />
          <div className="h-9 w-28 rounded bg-muted/50" />
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="rounded-xl border border-border/50 bg-card/40 p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-6 w-48 rounded bg-muted/60" />
          <div className="h-8 w-32 rounded bg-muted/50" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 w-full rounded bg-muted/30" />
          ))}
        </div>
      </div>
    </div>
  )
}

async function MonthlyKhataStream({ month }: { month: string }) {
  const payload = await getMonthKhataData(month)
  return <MonthlyKhataView initialPayload={payload} />
}

export default async function MonthlyKhataPage({ searchParams }: MonthlyKhataPageProps) {
  const params = await searchParams
  const month = params.month || monthKeyIST()

  const [yearStr, monthStr] = month.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(monthStr, 10) - 1] || month
  const monthTitle = `${monthName} ${yearStr}`

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Customer Khata"
        description={`Customer ledger book, monthly billings, advance tracking & dues • ${monthTitle}`}
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary">
            Ledger Book
          </Badge>
        }
      />

      <Suspense fallback={<KhataLoadingSkeleton />}>
        <MonthlyKhataStream month={month} />
      </Suspense>
    </div>
  )
}
