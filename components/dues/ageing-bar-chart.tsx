"use client"

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatINR, paiseToRupees } from "@/lib/money"
import type { AgeingBucketSummary } from "@/lib/dues"
import { Clock } from "lucide-react"

interface AgeingBarChartProps {
  data: AgeingBucketSummary[]
}

const BUCKET_COLORS: Record<string, string> = {
  "0-15": "#10b981", // Emerald
  "16-30": "#3b82f6", // Blue
  "31-60": "#f59e0b", // Amber
  "60+": "#f43f5e", // Rose
}

export function AgeingBarChart({ data }: AgeingBarChartProps) {
  const chartData = data.map((d) => ({
    name: d.bucket,
    label: d.label,
    amountRupees: paiseToRupees(d.totalPending),
    totalPending: d.totalPending,
    count: d.count,
    percentage: d.percentage,
    color: BUCKET_COLORS[d.bucket] || "#64748b",
  }))

  const totalDues = data.reduce((sum, d) => sum + d.totalPending, 0)

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              <span>Receivables Ageing Distribution</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Breakdown of pending debts by age: 0-15 days, 16-30 days, 31-60 days, and 60+ days
            </CardDescription>
          </div>
          <div className="text-xs font-semibold text-muted-foreground self-start sm:self-auto bg-muted px-2.5 py-1 rounded-md">
            Total Overdue: <span className="text-foreground">{formatINR(totalDues)}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis
                dataKey="label"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "currentColor", opacity: 0.7 }}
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
                        <p className="font-semibold text-foreground border-b pb-1" style={{ color: item.color }}>
                          {item.label}
                        </p>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Pending Amount:</span>
                          <span className="font-bold text-foreground">{formatINR(item.totalPending)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Customers:</span>
                          <span className="font-medium">{item.count} accounts</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Share of Dues:</span>
                          <span className="font-medium">{item.percentage}%</span>
                        </div>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Bar dataKey="amountRupees" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t mt-1">
          {chartData.map((item) => (
            <div key={item.name} className="flex items-center gap-2 p-1.5 rounded-lg bg-muted/30 text-xs">
              <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              <div className="min-w-0">
                <span className="font-medium text-foreground block truncate">{item.name} Days</span>
                <span className="text-[11px] text-muted-foreground">
                  {formatINR(item.totalPending, { showPaise: false })} ({item.count})
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
