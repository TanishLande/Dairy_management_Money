import { Suspense } from "react"
import Link from "next/link"
import { ShoppingCart, PlusCircle, Send, Table as TableIcon } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/money"
import { todayIST, formatDisplayDate } from "@/lib/dates"
import { getDashboardData } from "@/server/queries/dashboard"
import { DashboardQuickActions } from "@/components/dashboard/dashboard-quick-actions"
import { DashboardKpiToday } from "@/components/dashboard/dashboard-kpi-today"
import { DashboardKpiMonth } from "@/components/dashboard/dashboard-kpi-month"
import { DashboardCharts } from "@/components/dashboard/dashboard-charts"

export const dynamic = "force-dynamic"

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Banner Skeleton */}
      <div className="h-20 rounded-xl border border-primary/10 bg-primary/5 p-4" />

      {/* Quick Action Navigation Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded-xl border border-border/50 bg-card/60 p-4" />
        ))}
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl border border-border/50 bg-card/60 p-4 space-y-3">
            <div className="h-4 w-24 rounded bg-muted/60" />
            <div className="h-7 w-32 rounded bg-muted/80" />
            <div className="h-3 w-40 rounded bg-muted/40" />
          </div>
        ))}
      </div>

      {/* Month KPI Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl border border-border/50 bg-card/60 p-4 space-y-3">
            <div className="h-4 w-24 rounded bg-muted/60" />
            <div className="h-7 w-32 rounded bg-muted/80" />
            <div className="h-3 w-40 rounded bg-muted/40" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-xl border border-border/50 bg-card/60 p-5" />
        <div className="h-72 rounded-xl border border-border/50 bg-card/60 p-5" />
      </div>
    </div>
  )
}

async function DashboardContent() {
  const data = await getDashboardData()

  return (
    <div className="space-y-6">
      {/* Dairy Financial Balance & Relation Banner (डेअरी ताळेबंद व थकबाकी संबंध) */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm text-foreground">
              डेअरी ताळेबंद व भविष्यातील येणे (Dairy Financial Balance)
            </span>
            <Badge variant="outline" className="text-[11px] font-mono border-primary/30 text-primary">
              {data.thisMonth.monthKey}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            या महिन्यातील एकूण ग्राहकांचे बिल <strong className="text-blue-600 dark:text-blue-400">{formatINR(data.thisMonth.billed)}</strong> असून, ग्राहकांकडून भविष्यात येणे बाकी (Pending Amount to Receive in Future) <strong className="text-rose-600 dark:text-rose-400">{formatINR(data.thisMonth.pending)}</strong> आहे. आजची जमा रोख/UPI दैनिक हिशोबात नोंदवून त्वरित रिमाइंडर मेसेज पाठवू शकता.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button asChild size="sm" variant="outline" className="text-xs h-8 gap-1.5">
            <Link href="/monthly-khata">
              <span>खातावही (Khata)</span>
            </Link>
          </Button>

          <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-8 gap-1.5 shadow-xs">
            <Link href="/pending-dues">
              <Send className="size-3.5" />
              <span>थकबाकी मेसेज (Reminders)</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Quick Action Navigation Bar */}
      <DashboardQuickActions
        ordersCount={data.today.ordersCount}
        hasLedgerEntry={data.today.hasLedgerEntry}
        customersWithDuesCount={data.thisMonth.customersWithDuesCount}
      />

      {/* 1. Today's KPIs */}
      <DashboardKpiToday
        ordersCount={data.today.ordersCount}
        billed={data.today.billed}
        stockPurchased={data.today.stockPurchased}
        cashReceived={data.today.cashReceived}
        upiReceived={data.today.upiReceived}
        cardReceived={data.today.cardReceived}
        totalReceived={data.today.totalReceived}
        hasLedgerEntry={data.today.hasLedgerEntry}
      />

      {/* 2. This Month's KPIs */}
      <DashboardKpiMonth
        monthKey={data.thisMonth.monthKey}
        billed={data.thisMonth.billed}
        collected={data.thisMonth.collected}
        pending={data.thisMonth.pending}
        collectionRate={data.thisMonth.collectionRate}
        customersWithDuesCount={data.thisMonth.customersWithDuesCount}
      />

      {/* 3. Charts */}
      <DashboardCharts
        dailyBillingTrend={data.charts.dailyBillingTrend}
        paymentModeSplit={data.charts.paymentModeSplit}
        topProducts={data.charts.topProducts}
        topPendingCustomers={data.charts.topPendingCustomers}
      />
    </div>
  )
}

export default function DashboardPage() {
  const today = todayIST()
  const displayDate = formatDisplayDate(today, { includeDayOfWeek: true })

  return (
    <div className="space-y-6">
      <PageHeader
        title="डेअरी मुख्य डॅशबोर्ड (Dairy Dashboard)"
        description={`दैनिक व्यवहार, दूध वाटप व मासिक हिशोब सारांश • ${displayDate}`}
        badge={
          <Badge
            variant="secondary"
            className="font-semibold text-xs bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
          >
            IST चालू
          </Badge>
        }
        actions={
          <>
            <Button asChild size="sm" className="gap-1.5 font-medium shadow-xs">
              <Link href="/daily-orders">
                <ShoppingCart className="size-4" />
                <span>दैनिक खरेदी (Shop Intake)</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/daily-ledger">
                <PlusCircle className="size-4" />
                <span>दैनिक हिशोब (Daily Ledger)</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/monthly-khata">
                <TableIcon className="size-4" />
                <span>मासिक खातावही (Customer Khata)</span>
              </Link>
            </Button>
          </>
        }
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}
