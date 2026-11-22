"use client"

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatINR, paiseToRupees } from "@/lib/money"
import type { MonthLedgerData } from "@/server/queries/ledger"
import { BarChart3, PieChart as PieIcon } from "lucide-react"

interface MonthLedgerChartsProps {
  data: MonthLedgerData
}

export function MonthLedgerCharts({ data }: MonthLedgerChartsProps) {
  const { days, totals } = data

  // Prepare data for Daily Cashflow Bar/Line chart
  const barChartData = days.map((d) => ({
    name: `${d.dayNumber}`,
    dayLabel: `Day ${d.dayNumber}`,
    date: d.date,
    received: paiseToRupees(d.totalReceived),
    stock: paiseToRupees(d.stockPurchased),
    billed: paiseToRupees(d.totalBilled),
    receivedPaise: d.totalReceived,
    stockPaise: d.stockPurchased,
    billedPaise: d.totalBilled,
  }))

  // Prepare data for Payment Mode Donut Chart
  const totalCollectionsPaise = totals.cashReceived + totals.upiReceived + totals.cardReceived

  const pieData = [
    {
      name: "Cash",
      value: paiseToRupees(totals.cashReceived),
      paise: totals.cashReceived,
      color: "#10b981", // Emerald
    },
    {
      name: "UPI",
      value: paiseToRupees(totals.upiReceived),
      paise: totals.upiReceived,
      color: "#3b82f6", // Blue
    },
    {
      name: "Card",
      value: paiseToRupees(totals.cardReceived),
      paise: totals.cardReceived,
      color: "#8b5cf6", // Purple
    },
  ].filter((item) => item.paise > 0)

  // Fallback if no payments yet
  const hasPayments = pieData.length > 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Daily Received vs Stock Purchased Chart */}
      <Card className="border-border shadow-xs lg:col-span-2">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <BarChart3 className="size-4 text-primary" />
                <span>Daily Collections vs Stock Purchased</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Comparing daily incoming collections (Cash + UPI + Card) against raw milk & stock purchase costs
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart data={barChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                <XAxis
                  dataKey="name"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "currentColor", opacity: 0.6 }}
                />
                <YAxis
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "currentColor", opacity: 0.6 }}
                  tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload
                      return (
                        <div className="rounded-lg border bg-background p-3 shadow-md text-xs space-y-1.5">
                          <p className="font-semibold text-foreground border-b pb-1">
                            {item.dayLabel} ({item.date})
                          </p>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              ● Received:
                            </span>
                            <span className="font-medium">{formatINR(item.receivedPaise)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1">
                              ● Stock Cost:
                            </span>
                            <span className="font-medium">{formatINR(item.stockPaise)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-blue-500 dark:text-blue-400 flex items-center gap-1">
                              ● Billed:
                            </span>
                            <span className="font-medium">{formatINR(item.billedPaise)}</span>
                          </div>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                  formatter={(val) => {
                    if (val === "received") return "Received Collections"
                    if (val === "stock") return "Stock Purchased"
                    if (val === "billed") return "Total Billed Orders"
                    return val
                  }}
                />
                <Bar dataKey="received" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="stock" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Line type="monotone" dataKey="billed" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 2. Payment-Mode Donut Chart */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <PieIcon className="size-4 text-primary" />
            <span>Payment Mode Breakdown</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Month split across Cash, UPI, and Card
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2 flex flex-col items-center justify-center">
          {hasPayments ? (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload
                          const pct = totalCollectionsPaise > 0
                            ? ((item.paise / totalCollectionsPaise) * 100).toFixed(1)
                            : "0"
                          return (
                            <div className="rounded-lg border bg-background p-2.5 shadow-md text-xs">
                              <p className="font-semibold" style={{ color: item.color }}>
                                {item.name}: {formatINR(item.paise)}
                              </p>
                              <p className="text-muted-foreground">{pct}% of month collections</p>
                            </div>
                          )
                        }
                        return null
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend List */}
              <div className="w-full space-y-2 mt-2 pt-2 border-t">
                {pieData.map((item) => {
                  const pct = totalCollectionsPaise > 0
                    ? ((item.paise / totalCollectionsPaise) * 100).toFixed(1)
                    : "0"
                  return (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="font-medium text-foreground">{item.name}</span>
                        <span className="text-muted-foreground">({pct}%)</span>
                      </div>
                      <span className="font-semibold text-foreground">{formatINR(item.paise)}</span>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-center p-4 text-muted-foreground">
              <PieIcon className="size-10 stroke-1 mb-2 opacity-40" />
              <p className="text-sm font-medium">No Collections Recorded</p>
              <p className="text-xs mt-1">Record day-end entries to see collection breakdowns</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
