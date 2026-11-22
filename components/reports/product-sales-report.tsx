"use client"

import { Package, TrendingUp, BarChart2 } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"
import { type ProductSalesRow } from "@/server/queries/reports"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface ProductSalesReportProps {
  rows: ProductSalesRow[]
  totals: {
    quantitySold: number
    revenue: number
  }
}

export function ProductSalesReport({ rows, totals }: ProductSalesReportProps) {
  return (
    <div className="space-y-6">
      {/* 1. Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Products Sold"
          value={rows.length.toString()}
          icon={Package}
          variant="default"
          description="Distinct dairy products delivered"
        />

        <StatCard
          title="Total Quantity Delivered"
          value={totals.quantitySold.toLocaleString("en-IN", {
            maximumFractionDigits: 1,
          })}
          icon={BarChart2}
          variant="warning"
          description="Combined volume across all units"
        />

        <StatCard
          title="Total Product Revenue"
          value={formatINR(totals.revenue)}
          icon={TrendingUp}
          variant="primary"
          description="Aggregate product billing in range"
        />
      </div>

      {/* 2. Detailed Product Sales Table */}
      <Card className="shadow-xs overflow-hidden print:border-none print:shadow-none">
        <CardHeader className="pb-2 border-b bg-muted/20">
          <CardTitle className="text-base font-semibold">
            Product Volume & Revenue Breakdown
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Quantities delivered, weighted average rates, and percentage contribution
          </p>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-bold text-xs">Product Name</TableHead>
                <TableHead className="font-bold text-xs">Unit</TableHead>
                <TableHead className="font-bold text-xs text-right">Quantity Sold</TableHead>
                <TableHead className="font-bold text-xs text-right">Avg Rate</TableHead>
                <TableHead className="font-bold text-xs text-right">Total Revenue</TableHead>
                <TableHead className="font-bold text-xs text-right">Orders</TableHead>
                <TableHead className="font-bold text-xs text-right w-36">Sales Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                    No product delivery records found for the selected dates.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((p) => (
                  <TableRow key={p.productId}>
                    <TableCell className="font-semibold text-xs">
                      {p.productName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] uppercase font-mono">
                        {p.unit}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {p.quantitySold.toLocaleString("en-IN", {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 3,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatINR(p.averageRate)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold text-primary">
                      {formatINR(p.revenue)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {p.ordersCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${Math.min(100, p.percentageShare)}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold w-10 text-right">
                          {p.percentageShare.toFixed(1)}%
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
                  <TableCell className="text-xs text-muted-foreground">-</TableCell>
                  <TableCell className="text-right font-mono text-xs font-extrabold">
                    {totals.quantitySold.toLocaleString("en-IN", {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 3,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">-</TableCell>
                  <TableCell className="text-right font-mono text-xs font-extrabold text-primary">
                    {formatINR(totals.revenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {rows.reduce((sum, r) => sum + r.ordersCount, 0)}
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
  )
}
