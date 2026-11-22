"use client"

import { Wallet, PieChart as PieIcon, CheckCircle2 } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"
import { type PaymentModeSummaryItem } from "@/lib/reports"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"

interface PaymentModeReportProps {
  rows: PaymentModeSummaryItem[]
  totalAmount: number
  totalCount: number
}

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"]

export function PaymentModeReport({
  rows,
  totalAmount,
  totalCount,
}: PaymentModeReportProps) {
  const chartData = rows.map((r) => ({
    name: r.mode,
    value: r.amount / 100,
    amount: r.amount,
    percentage: r.percentage,
  }))

  const topMode = rows[0]?.mode || "None"

  return (
    <div className="space-y-6">
      {/* 1. Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Collections"
          value={formatINR(totalAmount)}
          icon={Wallet}
          variant="success"
          description="Cumulative money received across all channels"
        />

        <StatCard
          title="Total Transactions"
          value={totalCount.toString()}
          icon={CheckCircle2}
          variant="default"
          description="Number of successful payments logged"
        />

        <StatCard
          title="Primary Collection Mode"
          value={topMode}
          icon={PieIcon}
          variant="primary"
          description={
            rows[0]
              ? `${rows[0].percentage.toFixed(1)}% of total receipts`
              : "No transactions"
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2. Visual Donut Chart */}
        <Card className="shadow-xs lg:col-span-1 print:break-inside-avoid">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Mode Distribution
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Percentage share of collections
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full flex items-center justify-center">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartData.map((_, index) => (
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
                  No payment data in this period
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 3. Detailed Data Table */}
        <Card className="shadow-xs lg:col-span-2 overflow-hidden print:border-none print:shadow-none">
          <CardHeader className="pb-2 border-b bg-muted/20">
            <CardTitle className="text-base font-semibold">
              Payment Mode Breakdown
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Summary of all receipts by cash, UPI, card, bank deposit, and advance
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="font-bold text-xs">Payment Mode</TableHead>
                  <TableHead className="font-bold text-xs text-right">Transactions</TableHead>
                  <TableHead className="font-bold text-xs text-right">Total Amount</TableHead>
                  <TableHead className="font-bold text-xs text-right w-44">Share of Collections</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">
                      No payment records found for the selected dates.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((r) => (
                    <TableRow key={r.mode}>
                      <TableCell className="font-semibold text-xs flex items-center gap-2">
                        <span>{r.mode}</span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {r.count}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {formatINR(r.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 dark:bg-emerald-400 rounded-full"
                              style={{ width: `${Math.min(100, r.percentage)}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold w-12 text-right">
                            {r.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}

                {/* Totals Row */}
                {rows.length > 0 && (
                  <TableRow className="bg-muted/60 font-bold border-t-2 border-primary/20">
                    <TableCell className="text-xs uppercase tracking-wider font-extrabold">
                      TOTAL
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-extrabold">
                      {totalCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {formatINR(totalAmount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold">
                      100.0%
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </div>
  )
}
