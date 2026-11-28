import { Suspense } from "react"
import { BarChart3 } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { resolveDateRange, type DateRangePreset } from "@/lib/reports"
import { getReportsData } from "@/server/queries/reports"
import { ReportsView } from "@/components/reports/reports-view"

export const dynamic = "force-dynamic"

interface ReportsPageProps {
  searchParams: Promise<{
    preset?: string
    startDate?: string
    endDate?: string
  }>
}

function ReportsLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Date preset tabs skeleton */}
      <div className="h-10 w-96 rounded-lg bg-muted/60" />

      {/* KPI Cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-border/50 bg-card/60 p-4 space-y-2">
            <div className="h-4 w-24 rounded bg-muted/50" />
            <div className="h-7 w-32 rounded bg-muted/70" />
          </div>
        ))}
      </div>

      {/* Charts & Tables skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-xl border border-border/50 bg-card/50 p-5" />
        <div className="h-72 rounded-xl border border-border/50 bg-card/50 p-5" />
      </div>
    </div>
  )
}

async function ReportsStream({
  startDate,
  endDate,
  preset,
}: {
  startDate: string
  endDate: string
  preset: DateRangePreset
}) {
  const data = await getReportsData(startDate, endDate)
  return <ReportsView initialData={data} initialPreset={preset} />
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams
  const preset = (params.preset as DateRangePreset) || "this_month"
  const range = resolveDateRange(
    preset,
    new Date(),
    params.startDate,
    params.endDate
  )

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Reports & Analytics"
          description={`Business performance, product demand, customer statements, and payment modes • ${range.label}`}
          badge={
            <Badge variant="outline" className="font-semibold text-xs gap-1">
              <BarChart3 className="size-3 text-primary" />
              <span>Business Intelligence</span>
            </Badge>
          }
        />
      </div>

      <Suspense fallback={<ReportsLoadingSkeleton />}>
        <ReportsStream
          startDate={range.startDate}
          endDate={range.endDate}
          preset={range.preset}
        />
      </Suspense>
    </div>
  )
}
