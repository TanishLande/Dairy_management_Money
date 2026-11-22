import { getDailyOrdersData } from "@/server/queries/orders"
import { DailyOrdersManager } from "@/components/orders/daily-orders-manager"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { todayIST, formatDisplayDate } from "@/lib/dates"

interface DailyOrdersPageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function DailyOrdersPage({ searchParams }: DailyOrdersPageProps) {
  const params = await searchParams
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
    ? params.date
    : todayIST()

  const data = await getDailyOrdersData(date)
  const displayDate = formatDisplayDate(date, { includeDayOfWeek: true })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Orders Matrix"
        description={`Fast customer delivery quantities and instant bill calculation • ${displayDate}`}
        badge={
          <Badge variant="secondary" className="font-semibold text-xs">
            {data.products.length} Products Catalog
          </Badge>
        }
      />

      <DailyOrdersManager initialData={data} />
    </div>
  )
}
