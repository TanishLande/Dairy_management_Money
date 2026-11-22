"use client"

import { TrendingUp, Truck, Receipt, PiggyBank, Percent } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"
import { type MonthlyProfitRow } from "@/server/queries/reports"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"

interface ProfitOverviewReportProps {
  rows: MonthlyProfitRow[]
  totals: {
    billed: number
    stockPurchased: number
    expenses: number
    netProfit: number
    marginPercent: number
  }
}

export function ProfitOverviewReport({ rows, totals }: ProfitOverviewReportProps) {
  const chartData = rows.map((r) => ({
    period: r.period,
    billedRupees: r.billed / 100,
    stockRupees: r.stockPurchased / 100,
    expensesRupees: r.expenses / 100,
    profitRupees: r.netProfit / 100,
    marginPercent: r.marginPercent,
  }))

  return (
    <div className="space-y-6">
      {/* 1. Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Billed Sales"
          value={formatINR(totals.billed)}
          icon={TrendingUp}
          variant="primary"
          description="Customer deliveries revenue"
        />

        <StatCard
          title="Stock Procurement"
          value={formatINR(totals.stockPurchased)}
          icon={Truck}
          variant="warning"
          description="Cost of raw milk & dairy stock"
        />

        <StatCard
          title="Operating Expenses"
          value={formatINR(totals.expenses)}
          icon={Receipt}
          variant="default"
          description="Electricity, diesel, repairs"
        />

        <StatCard
          title="Net Operating Profit"
          value={formatINR(totals.netProfit)}
          icon={PiggyBank}
          variant={totals.netProfit >= 0 ? "success" : "destructive"}
          description="Billed − Stock − Expenses"
        />

        <StatCard
          title="Profit Margin"
          value={`${totals.marginPercent.toFixed(1)}%`}
          icon={Percent}
          variant={totals.marginPercent >= 20 ? "success" : "warning"}
          description="Net profit over billed sales"
        />
      </div>

      {/* 2. Visual Profit Chart */}
      {chartData.length > 0 && (
        <Card className="shadow-xs print:break-inside-avoid">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Monthly Revenue vs Stock Cost vs Profit
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Comparison across monthly accounting periods (in Rupees)
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="period" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => [
                      formatINR(Number(val) * 100),
                      name === "billedRupees"
                        ? "Billed Sales"
                        : name === "stockRupees"
                        ? "Stock Purchased"
                        : "Net Profit",
                    ]}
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
                    formatter={(val) => (
                      <span className="text-xs text-foreground">
                        {val === "billedRupees"
                          ? "Billed Sales"
                          : val === "stockRupees"
                          ? "Stock Purchased"
                          : "Net Profit"}
                      </span>
                    )}
                  />
                  <Bar dataKey="billedRupees" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="stockRupees" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="profitRupees" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. Detailed Data Table */}
      <Card className="shadow-xs overflow-hidden print:border-none print:shadow-none">
        <CardHeader className="pb-2 border-b bg-muted/20">
          <CardTitle className="text-base font-semibold">
            Profit & Margin Statement
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Calculated as: Billed Revenue − Stock Purchased − Operating Expenses
          </p>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-bold text-xs">Period (Month)</TableHead>
                <TableHead className="font-bold text-xs text-right">Billed Sales</TableHead>
                <TableHead className="font-bold text-xs text-right">Stock Purchased</TableHead>
                <TableHead className="font-bold text-xs text-right">Operating Expenses</TableHead>
                <TableHead className="font-bold text-xs text-right">Net Profit</TableHead>
                <TableHead className="font-bold text-xs text-right">Profit Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                    No orders or ledger records found in the selected date range.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.period}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {r.period}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatINR(r.billed)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                      {formatINR(r.stockPurchased)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatINR(r.expenses)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-bold ${
                        r.netProfit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatINR(r.netProfit)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      <Badge
                        variant={r.marginPercent >= 20 ? "secondary" : "outline"}
                        className={`text-[11px] ${
                          r.marginPercent < 0
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : ""
                        }`}
                      >
                        {r.marginPercent.toFixed(1)}%
                      </Badge>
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
                  <TableCell className="text-right font-mono text-xs">
                    {formatINR(totals.billed)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                    {formatINR(totals.stockPurchased)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {formatINR(totals.expenses)}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-extrabold ${
                      totals.netProfit >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {formatINR(totals.netProfit)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    <Badge variant="secondary" className="font-bold text-xs">
                      {totals.marginPercent.toFixed(1)}%
                    </Badge>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}
