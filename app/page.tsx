import Link from "next/link"
import { ShoppingCart, PlusCircle, Send } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { todayIST, formatDisplayDate } from "@/lib/dates"
import { getDashboardData } from "@/server/queries/dashboard"
import { DashboardQuickActions } from "@/components/dashboard/dashboard-quick-actions"
import { DashboardKpiToday } from "@/components/dashboard/dashboard-kpi-today"
import { DashboardKpiMonth } from "@/components/dashboard/dashboard-kpi-month"
import { DashboardCharts } from "@/components/dashboard/dashboard-charts"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const today = todayIST()
  const displayDate = formatDisplayDate(today, { includeDayOfWeek: true })
  const data = await getDashboardData()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dairy Dashboard"
        description={`Daily operations & monthly billing summary • ${displayDate}`}
        badge={
          <Badge
            variant="secondary"
            className="font-semibold text-xs bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
          >
            IST Active
          </Badge>
        }
        actions={
          <>
            <Button asChild size="sm" className="gap-1.5 font-medium shadow-xs">
              <Link href="/daily-orders">
                <ShoppingCart className="size-4" />
                <span>Enter Daily Orders</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/daily-ledger">
                <PlusCircle className="size-4" />
                <span>Record Stock & Cash</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/pending-dues">
                <Send className="size-4" />
                <span>Send Reminders</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* Quick Action Navigation Bar */}
      <DashboardQuickActions
        ordersCount={data.today.ordersCount}
        hasLedgerEntry={data.today.hasLedgerEntry}
        customersWithDuesCount={data.thisMonth.customersWithDuesCount}
      />

      {/* 1. Today's KPIs: orders count, billed, stock purchased, cash/UPI/card received */}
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

      {/* 2. This Month's KPIs: billed, collected, pending, collection % */}
      <DashboardKpiMonth
        monthKey={data.thisMonth.monthKey}
        billed={data.thisMonth.billed}
        collected={data.thisMonth.collected}
        pending={data.thisMonth.pending}
        collectionRate={data.thisMonth.collectionRate}
        customersWithDuesCount={data.thisMonth.customersWithDuesCount}
      />

      {/* 3. Charts: daily billing trend, payment-mode split, top 5 products, top pending customers */}
      <DashboardCharts
        dailyBillingTrend={data.charts.dailyBillingTrend}
        paymentModeSplit={data.charts.paymentModeSplit}
        topProducts={data.charts.topProducts}
        topPendingCustomers={data.charts.topPendingCustomers}
      />
    </div>
  )
}
