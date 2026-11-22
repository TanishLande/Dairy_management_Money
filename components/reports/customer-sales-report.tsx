"use client"

import { useState } from "react"
import Link from "next/link"
import { Users, TrendingUp, CheckCircle2, AlertTriangle, Search } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"
import { type CustomerSalesRow } from "@/server/queries/reports"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

interface CustomerSalesReportProps {
  rows: CustomerSalesRow[]
  totals: {
    totalBilled: number
    totalPaid: number
    netBalance: number
  }
}

export function CustomerSalesReport({ rows, totals }: CustomerSalesReportProps) {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredRows = rows.filter((r) => {
    const term = searchTerm.toLowerCase()
    return (
      r.customerName.toLowerCase().includes(term) ||
      r.phone.includes(term) ||
      (r.area && r.area.toLowerCase().includes(term))
    )
  })

  return (
    <div className="space-y-6">
      {/* 1. Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Customers in Period"
          value={rows.length.toString()}
          icon={Users}
          variant="default"
          description="Customers with orders or payments"
        />

        <StatCard
          title="Total Billed Deliveries"
          value={formatINR(totals.totalBilled)}
          icon={TrendingUp}
          variant="primary"
          description="Sum of order invoices in period"
        />

        <StatCard
          title="Total Payments Received"
          value={formatINR(totals.totalPaid)}
          icon={CheckCircle2}
          variant="success"
          description="Cash, UPI, and bank payments"
        />

        <StatCard
          title="Net Period Outstanding"
          value={formatINR(totals.netBalance)}
          icon={AlertTriangle}
          variant={totals.netBalance > 0 ? "destructive" : "default"}
          description="Billed sales minus payments"
        />
      </div>

      {/* 2. Customer Statement Table */}
      <Card className="shadow-xs overflow-hidden print:border-none print:shadow-none">
        <CardHeader className="pb-3 border-b bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold">
              Customer Sales & Payment Ledger
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Billing and collections recorded per customer for the selected dates
            </p>
          </div>
          <div className="relative w-full sm:w-64 print:hidden">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Filter customer, phone, area..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-9 text-xs bg-background"
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-bold text-xs">Customer</TableHead>
                <TableHead className="font-bold text-xs">Phone</TableHead>
                <TableHead className="font-bold text-xs">Area</TableHead>
                <TableHead className="font-bold text-xs text-right">Orders</TableHead>
                <TableHead className="font-bold text-xs text-right">Total Billed</TableHead>
                <TableHead className="font-bold text-xs text-right">Total Paid</TableHead>
                <TableHead className="font-bold text-xs text-right">Net Period Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                    {searchTerm ? "No customers matching your search query." : "No customer records found."}
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((c) => (
                  <TableRow key={c.customerId}>
                    <TableCell className="font-semibold text-xs">
                      <Link
                        href={`/customers/${c.customerId}`}
                        className="hover:underline text-primary"
                      >
                        {c.customerName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {c.phone}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.area || "General"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {c.orderCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatINR(c.totalBilled)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      {formatINR(c.totalPaid)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-bold ${
                        c.netBalance > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : c.netBalance < 0
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      {formatINR(c.netBalance)}
                    </TableCell>
                  </TableRow>
                ))
              )}

              {/* Totals Row */}
              {filteredRows.length > 0 && (
                <TableRow className="bg-muted/60 font-bold border-t-2 border-primary/20">
                  <TableCell className="text-xs uppercase tracking-wider font-extrabold">
                    TOTAL ({filteredRows.length})
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">-</TableCell>
                  <TableCell className="text-xs text-muted-foreground">-</TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {filteredRows.reduce((sum, r) => sum + r.orderCount, 0)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-extrabold">
                    {formatINR(filteredRows.reduce((sum, r) => sum + r.totalBilled, 0))}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatINR(filteredRows.reduce((sum, r) => sum + r.totalPaid, 0))}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-extrabold ${
                      totals.netBalance > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {formatINR(
                      filteredRows.reduce((sum, r) => sum + r.netBalance, 0)
                    )}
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
