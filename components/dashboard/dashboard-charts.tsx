"use client"

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatINR } from "@/lib/money"
import { type PaymentModeSummaryItem } from "@/lib/reports"
import Link from "next/link"
import { ArrowUpRight, TrendingUp, AlertTriangle, Package, Wallet } from "lucide-react"

interface DashboardChartsProps {
  dailyBillingTrend: {
    date: string
    displayDate: string
    billed: number
    ordersCount: number
  }[]
  paymentModeSplit: PaymentModeSummaryItem[]
  topProducts: {
    id: string
    name: string
    unit: string
    quantitySold: number
    revenue: number
    percentageShare: number
  }[]
  topPendingCustomers: {
    id: string
    name: string
    phone: string
    area: string | null
    pendingAmount: number
    daysOverdue: number
  }[]
}

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"]

export function DashboardCharts({
  dailyBillingTrend,
  paymentModeSplit,
  topProducts,
  topPendingCustomers,
}: DashboardChartsProps) {
  // Format data for Recharts
  const trendChartData = dailyBillingTrend.map((d) => ({
    displayDate: d.displayDate,
    amountRupees: d.billed / 100,
    billed: d.billed,
    ordersCount: d.ordersCount,
  }))

  const pieChartData = paymentModeSplit.map((item) => ({
    name: item.mode,
    value: item.amount / 100,
    amount: item.amount,
    percentage: item.percentage,
  }))

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Daily Billing Trend (Last 14 Days) */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              <span>Daily Billing Trend</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Last 14 days order revenue in Rupees
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
            <Link href="/daily-orders">
              <span>Orders</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            {trendChartData.some((d) => d.billed > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="billingGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="displayDate"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val) * 100), "Billed"]}
                    labelFormatter={(label) => `Date: ${label}`}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amountRupees"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#billingGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No orders recorded in the last 14 days
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. Payment-Mode Split */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Wallet className="size-4 text-emerald-600" />
              <span>Payment Mode Breakdown</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Collections share by cash, UPI, card, and bank
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
            <Link href="/daily-ledger">
              <span>Ledger</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full flex items-center justify-center">
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val) * 100), "Collected"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span className="text-xs text-foreground">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-muted-foreground">
                No collection records logged for this period
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 3. Top 5 Products by Revenue */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Package className="size-4 text-primary" />
              <span>Top 5 Products by Revenue</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Highest contributing products this month
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
            <Link href="/products">
              <span>Products</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {topProducts.length > 0 ? (
            <div className="space-y-3.5 pt-1">
              {topProducts.map((p, idx) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-medium">
                      <span className="size-5 rounded-full bg-muted flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                        {idx + 1}
                      </span>
                      <span>{p.name}</span>
                      <span className="text-muted-foreground">
                        ({p.quantitySold.toLocaleString("en-IN", { maximumFractionDigits: 1 })}{" "}
                        {p.unit.toLowerCase()})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-semibold">{formatINR(p.revenue)}</span>
                      <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                        {p.percentageShare}%
                      </Badge>
                    </div>
                  </div>
                  {/* Progress bar */}
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, p.percentageShare)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
              No product order data available for this month
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Top Pending Customers */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="size-4 text-rose-600" />
              <span>Top Pending Dues</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Customers with largest outstanding balances
            </p>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
            <Link href="/pending-dues">
              <span>View All</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {topPendingCustomers.length > 0 ? (
            <div className="space-y-2.5 pt-1">
              {topPendingCustomers.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/customers/${c.id}`}
                        className="text-xs font-semibold hover:underline truncate"
                      >
                        {c.name}
                      </Link>
                      {c.daysOverdue > 30 && (
                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4">
                          {c.daysOverdue}d overdue
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {c.phone} {c.area ? `• ${c.area}` : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold font-mono text-rose-600 dark:text-rose-400">
                      {formatINR(c.pendingAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
              All customer khata accounts are completely settled
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
