import { Suspense } from "react"
import { getDailyInventoryData } from "@/server/queries/inventory"
import { DailyInventoryView } from "@/components/orders/daily-inventory-view"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { todayIST, formatDisplayDate } from "@/lib/dates"
import { Package } from "lucide-react"

export const dynamic = "force-dynamic"

interface OrdersPageProps {
  searchParams: Promise<{ date?: string }>
}

function OrdersLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Date Bar & Controls Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-border/50 bg-card/60">
        <div className="flex items-center gap-2">
          <div className="h-9 w-48 rounded bg-muted/60" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded bg-muted/50" />
          <div className="h-9 w-28 rounded bg-muted/50" />
        </div>
      </div>

      {/* Product Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-44 rounded-xl border border-border/50 bg-card/50 p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="space-y-1.5">
                <div className="h-5 w-28 rounded bg-muted/70" />
                <div className="h-3 w-16 rounded bg-muted/40" />
              </div>
              <div className="h-5 w-12 rounded bg-muted/50" />
            </div>
            <div className="h-10 w-full rounded bg-muted/40" />
            <div className="h-4 w-20 rounded bg-muted/40" />
          </div>
        ))}
      </div>
    </div>
  )
}

async function DailyInventoryStream({ date }: { date: string }) {
  const data = await getDailyInventoryData(date)
  return <DailyInventoryView initialData={data} />
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
    ? params.date
    : todayIST()

  const displayDate = formatDisplayDate(date, { includeDayOfWeek: true })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Orders / Shop Intake (दैनिक खरेदी / आवक)"
        description={`Record daily milk & dairy materials bought in your shop • ${displayDate}`}
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary gap-1">
            <Package className="size-3 text-primary" />
            <span>Shop Intake</span>
          </Badge>
        }
      />

      <Suspense fallback={<OrdersLoadingSkeleton />}>
        <DailyInventoryStream date={date} />
      </Suspense>
    </div>
  )
}
