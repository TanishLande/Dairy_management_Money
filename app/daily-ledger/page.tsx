import { Suspense } from "react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { todayIST, monthKeyIST, formatDisplayDate } from "@/lib/dates"
import { getDailyLedgerData, getMonthLedgerData } from "@/server/queries/ledger"
import { DailyLedgerView } from "@/components/ledger/daily-ledger-view"

interface DailyLedgerPageProps {
  searchParams: Promise<{
    date?: string
    month?: string
    tab?: string
  }>
}

function LedgerLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Financial relation banner placeholder */}
      <div className="h-20 rounded-xl border border-primary/20 bg-primary/5 p-4" />

      {/* Mode / tab cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl border border-border/50 bg-card/60 p-4 space-y-2">
            <div className="h-4 w-24 rounded bg-muted/50" />
            <div className="h-6 w-32 rounded bg-muted/70" />
          </div>
        ))}
      </div>

      {/* Content Form / Table Skeleton */}
      <div className="h-64 rounded-xl border border-border/50 bg-card/40 p-5 space-y-4">
        <div className="h-6 w-44 rounded bg-muted/60" />
        <div className="space-y-3">
          <div className="h-10 w-full rounded bg-muted/40" />
          <div className="h-10 w-full rounded bg-muted/40" />
        </div>
      </div>
    </div>
  )
}

async function DailyLedgerStream({
  date,
  month,
  tab,
}: {
  date: string
  month: string
  tab: string
}) {
  const [dailyContext, monthData] = await Promise.all([
    getDailyLedgerData(date),
    getMonthLedgerData(month),
  ])

  return (
    <DailyLedgerView
      initialDate={date}
      initialMonth={month}
      initialTab={tab}
      dailyContext={dailyContext}
      monthData={monthData}
    />
  )
}

export default async function DailyLedgerPage({ searchParams }: DailyLedgerPageProps) {
  const params = await searchParams
  const today = todayIST()
  const date = params.date || today
  const month = params.month || monthKeyIST(date)
  const tab = params.tab || "day"

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Ledger & Cashflow"
        description={`Record stock procurement costs & collections split into Cash, UPI, and Card • ${formatDisplayDate(date, { includeDayOfWeek: true })}`}
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary">
            Day-End Close
          </Badge>
        }
      />

      <Suspense fallback={<LedgerLoadingSkeleton />}>
        <DailyLedgerStream date={date} month={month} tab={tab} />
      </Suspense>
    </div>
  )
}
