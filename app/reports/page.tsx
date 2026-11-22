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

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams
  const preset = (params.preset as DateRangePreset) || "this_month"
  const range = resolveDateRange(
    preset,
    new Date(),
    params.startDate,
    params.endDate
  )

  const data = await getReportsData(range.startDate, range.endDate)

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

      <ReportsView initialData={data} initialPreset={range.preset} />
    </div>
  )
}
