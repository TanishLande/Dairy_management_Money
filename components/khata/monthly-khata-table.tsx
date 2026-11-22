"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import {
  Search,
  Receipt,
  FileText,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowUpDown,
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatINR } from "@/lib/money"
import { PaymentDialog } from "./payment-dialog"
import type { CustomerKhataRow } from "@/server/queries/khata"
import type { KhataStatus } from "@/lib/khata"

interface MonthlyKhataTableProps {
  customers: CustomerKhataRow[]
  monthKey: string
  isMonthClosed?: boolean
  onRefresh?: () => void
}

export function MonthlyKhataTable({
  customers,
  monthKey,
  isMonthClosed = false,
  onRefresh,
}: MonthlyKhataTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [sortBy, setSortBy] = useState<"name" | "billed" | "closing">("closing")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  // Filter customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((cust) => {
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchesName = cust.name.toLowerCase().includes(q)
        const matchesPhone = cust.phone.toLowerCase().includes(q)
        const matchesArea = cust.area?.toLowerCase().includes(q) || false
        if (!matchesName && !matchesPhone && !matchesArea) return false
      }

      // Status filter
      if (statusFilter !== "ALL" && cust.status !== statusFilter) {
        return false
      }

      return true
    })
  }, [customers, search, statusFilter])

  // Sort customers
  const sortedCustomers = useMemo(() => {
    return [...filteredCustomers].sort((a, b) => {
      let cmp = 0
      if (sortBy === "name") {
        cmp = a.name.localeCompare(b.name)
      } else if (sortBy === "billed") {
        cmp = a.totalBilled - b.totalBilled
      } else if (sortBy === "closing") {
        cmp = a.closingBalance - b.closingBalance
      }
      return sortOrder === "asc" ? cmp : -cmp
    })
  }, [filteredCustomers, sortBy, sortOrder])

  // Filtered Totals
  const filteredTotals = useMemo(() => {
    let opening = 0
    let billed = 0
    let advance = 0
    let paid = 0
    let pending = 0
    let credit = 0

    for (const c of filteredCustomers) {
      opening += c.openingBalance
      billed += c.totalBilled
      advance += c.advancePaid
      paid += c.totalPaid
      if (c.closingBalance > 0) {
        pending += c.closingBalance
      } else if (c.closingBalance < 0) {
        credit += Math.abs(c.closingBalance)
      }
    }

    return {
      opening,
      billed,
      advance,
      paid,
      pending,
      credit,
      net: pending - credit,
    }
  }, [filteredCustomers])

  const toggleSort = (col: "name" | "billed" | "closing") => {
    if (sortBy === col) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(col)
      setSortOrder(col === "name" ? "asc" : "desc")
    }
  }

  const renderStatusBadge = (status: KhataStatus) => {
    switch (status) {
      case "PAID":
        return (
          <Badge variant="outline" className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-[10px] gap-1 px-1.5">
            <CheckCircle2 className="size-3" /> Paid
          </Badge>
        )
      case "PARTIALLY_PAID":
        return (
          <Badge variant="outline" className="text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-[10px] gap-1 px-1.5">
            <Clock className="size-3" /> Partially Paid
          </Badge>
        )
      case "UNPAID":
        return (
          <Badge variant="destructive" className="text-[10px] gap-1 px-1.5">
            <AlertCircle className="size-3" /> Unpaid
          </Badge>
        )
      case "CREDIT":
        return (
          <Badge variant="outline" className="text-purple-700 bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-[10px] gap-1 px-1.5">
            <Sparkles className="size-3" /> Advance / Credit
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-4">
      {/* Controls Bar: Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search customer name, phone, area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-9 bg-background"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={(val) => { if (val) setStatusFilter(val) }}>
            <SelectTrigger className="w-44 text-xs h-9 bg-background">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses ({customers.length})</SelectItem>
              <SelectItem value="UNPAID">Unpaid</SelectItem>
              <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
              <SelectItem value="PAID">Paid in Full</SelectItem>
              <SelectItem value="CREDIT">Advance / Credit</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TanStack Table Container */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="font-semibold cursor-pointer select-none" onClick={() => toggleSort("name")}>
                  <div className="flex items-center gap-1">
                    <span>Customer</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead className="text-right font-semibold">Opening (₹)</TableHead>
                <TableHead className="text-right font-semibold cursor-pointer select-none" onClick={() => toggleSort("billed")}>
                  <div className="flex items-center justify-end gap-1">
                    <span>Billed (₹)</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead className="text-right font-semibold">Advance (₹)</TableHead>
                <TableHead className="text-right font-semibold">Payments (₹)</TableHead>
                <TableHead className="text-right font-semibold cursor-pointer select-none" onClick={() => toggleSort("closing")}>
                  <div className="flex items-center justify-end gap-1">
                    <span>Closing (₹)</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead className="text-center font-semibold">Status</TableHead>
                <TableHead className="text-right font-semibold pr-4">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCustomers.length > 0 ? (
                sortedCustomers.map((c) => {
                  const isCredit = c.closingBalance < 0
                  const isZero = c.closingBalance === 0

                  return (
                    <TableRow key={c.customerId} className="hover:bg-muted/40 transition-colors">
                      {/* Customer Info */}
                      <TableCell className="font-medium">
                        <Link
                          href={`/monthly-khata/${c.customerId}?month=${monthKey}`}
                          className="hover:text-primary transition-colors block"
                        >
                          <div className="font-semibold text-foreground text-xs">{c.name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {c.phone} {c.area ? `• ${c.area}` : ""}
                          </div>
                        </Link>
                      </TableCell>

                      {/* Opening Balance */}
                      <TableCell className="text-right font-mono">
                        {c.openingBalance > 0 ? (
                          formatINR(c.openingBalance, { showPaise: false })
                        ) : c.openingBalance < 0 ? (
                          <span className="text-purple-600 dark:text-purple-400">
                            {formatINR(c.openingBalance, { showPaise: false })}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">₹0</span>
                        )}
                      </TableCell>

                      {/* Total Billed */}
                      <TableCell className="text-right font-mono font-medium text-blue-600 dark:text-blue-400">
                        {c.totalBilled > 0 ? (
                          formatINR(c.totalBilled, { showPaise: false })
                        ) : (
                          <span className="text-muted-foreground">₹0</span>
                        )}
                      </TableCell>

                      {/* Advance Paid */}
                      <TableCell className="text-right font-mono">
                        {c.advancePaid > 0 ? (
                          <span className="text-amber-600 dark:text-amber-400">
                            {formatINR(c.advancePaid, { showPaise: false })}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      {/* Total Paid */}
                      <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                        {c.totalPaid > 0 ? (
                          formatINR(c.totalPaid, { showPaise: false })
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      {/* Closing Balance */}
                      <TableCell className="text-right font-mono font-bold">
                        {isZero ? (
                          <span className="text-emerald-600 dark:text-emerald-400">₹0</span>
                        ) : isCredit ? (
                          <span className="text-purple-600 dark:text-purple-400" title="Credit / Advance">
                            {formatINR(c.closingBalance, { showPaise: false })}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">
                            {formatINR(c.closingBalance, { showPaise: false })}
                          </span>
                        )}
                      </TableCell>

                      {/* Status Chip */}
                      <TableCell className="text-center">
                        {renderStatusBadge(c.status)}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <PaymentDialog
                            customerId={c.customerId}
                            customerName={c.name}
                            monthKey={monthKey}
                            pendingBalancePaise={c.closingBalance > 0 ? c.closingBalance : 0}
                            isMonthClosed={isMonthClosed}
                            onSuccess={onRefresh}
                            trigger={
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isMonthClosed}
                                className="h-7 px-2 text-[11px] gap-1"
                                title="Record payment"
                              >
                                <CreditCard className="size-3 text-emerald-600" />
                                <span>Pay</span>
                              </Button>
                            }
                          />

                          <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-[11px] gap-1 hover:text-primary">
                            <Link href={`/monthly-khata/${c.customerId}?month=${monthKey}`}>
                              <FileText className="size-3" />
                              <span>Statement</span>
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <Receipt className="size-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">No customers found</p>
                    <p className="text-xs">Adjust your search or filter to see customers</p>
                  </TableCell>
                </TableRow>
              )}

              {/* Totals Row */}
              {sortedCustomers.length > 0 && (
                <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
                  <TableCell className="font-bold">
                    TOTALS ({sortedCustomers.length} accounts)
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {formatINR(filteredTotals.opening, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                    {formatINR(filteredTotals.billed, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-amber-600 dark:text-amber-400">
                    {formatINR(filteredTotals.advance, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                    {formatINR(filteredTotals.paid, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-rose-600 dark:text-rose-400">
                    {formatINR(filteredTotals.pending, { showPaise: false })}
                  </TableCell>
                  <TableCell colSpan={2} className="text-right pr-4 text-xs font-medium text-muted-foreground">
                    Net Pending: {formatINR(filteredTotals.net)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
