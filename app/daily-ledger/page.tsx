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

export default async function DailyLedgerPage({ searchParams }: DailyLedgerPageProps) {
  const params = await searchParams
  const today = todayIST()
  const date = params.date || today
  const month = params.month || monthKeyIST(date)
  const tab = params.tab || "day"

  const [dailyContext, monthData] = await Promise.all([
    getDailyLedgerData(date),
    getMonthLedgerData(month),
  ])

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

      <DailyLedgerView
        initialDate={date}
        initialMonth={month}
        initialTab={tab}
        dailyContext={dailyContext}
        monthData={monthData}
      />
    </div>
  )
}
