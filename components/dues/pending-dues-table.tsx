"use client"

import { useState, useMemo, useEffect } from "react"
import Link from "next/link"
import {
  Search,
  ArrowUpDown,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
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
import { formatDisplayDate } from "@/lib/dates"
import { generateWhatsAppReminderMessage } from "@/lib/khata"
import { PaymentDialog } from "@/components/khata/payment-dialog"
import { CustomerPendingTimelineDialog } from "./customer-pending-timeline-dialog"
import { SingleReminderDialog } from "./single-reminder-dialog"
import type { CustomerDueRow, AgeingBucket, RiskLevel } from "@/lib/dues"

interface PendingDuesTableProps {
  dues: CustomerDueRow[]
  monthKey: string
  areas: string[]
  dairyName?: string
  upiId?: string | null
  onPaymentSuccess?: () => void
}

export function PendingDuesTable({
  dues,
  monthKey,
  areas,
  dairyName = "DairyBook",
  upiId,
  onPaymentSuccess,
}: PendingDuesTableProps) {
  const [search, setSearch] = useState("")
  const [selectedArea, setSelectedArea] = useState<string>("ALL")
  const [selectedBucket, setSelectedBucket] = useState<string>("ALL")
  const [minAmount, setMinAmount] = useState<string>("0")
  const [sortBy, setSortBy] = useState<"pending" | "overdue" | "name">("pending")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  const [localDues, setLocalDues] = useState<CustomerDueRow[]>(dues)

  useEffect(() => {
    setLocalDues(dues)
  }, [dues])

  // Instant optimistic update when payment is recorded
  const handlePaymentRecorded = (customerId: string, amountPaise: number) => {
    setLocalDues((prev) =>
      prev
        .map((d) => {
          if (d.customerId !== customerId) return d
          const remaining = d.pendingBalance - amountPaise
          return {
            ...d,
            pendingBalance: Math.max(remaining, 0),
            totalPaid: d.totalPaid + amountPaise,
          }
        })
        .filter((d) => d.pendingBalance > 0)
    )
  }

  // Filter dues
  const filteredDues = useMemo(() => {
    const minPaise = parseInt(minAmount, 10) * 100

    return localDues.filter((row) => {
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchesName = row.name.toLowerCase().includes(q)
        const matchesPhone = row.phone.toLowerCase().includes(q)
        const matchesArea = row.area?.toLowerCase().includes(q) || false
        if (!matchesName && !matchesPhone && !matchesArea) return false
      }

      // Area filter
      if (selectedArea !== "ALL" && row.area !== selectedArea) {
        return false
      }

      // Bucket filter
      if (selectedBucket !== "ALL" && row.ageingBucket !== selectedBucket) {
        return false
      }

      // Min amount filter
      if (minPaise > 0 && row.pendingBalance < minPaise) {
        return false
      }

      return true
    })
  }, [dues, search, selectedArea, selectedBucket, minAmount])

  // Sort dues
  const sortedDues = useMemo(() => {
    return [...filteredDues].sort((a, b) => {
      let cmp = 0
      if (sortBy === "pending") {
        cmp = a.pendingBalance - b.pendingBalance
      } else if (sortBy === "overdue") {
        cmp = a.daysOverdue - b.daysOverdue
      } else if (sortBy === "name") {
        cmp = a.name.localeCompare(b.name)
      }
      return sortOrder === "asc" ? cmp : -cmp
    })
  }, [filteredDues, sortBy, sortOrder])

  // Filtered Totals
  const totals = useMemo(() => {
    let billed = 0
    let paid = 0
    let pending = 0
    for (const d of filteredDues) {
      billed += d.totalBilled
      paid += d.totalPaid
      pending += d.pendingBalance
    }
    return { billed, paid, pending }
  }, [filteredDues])

  const toggleSort = (col: "pending" | "overdue" | "name") => {
    if (sortBy === col) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(col)
      setSortOrder("desc")
    }
  }

  const renderRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case "CRITICAL":
        return (
          <Badge variant="destructive" className="text-[10px] px-1 py-0 h-4 bg-rose-600 text-white font-bold gap-0.5">
            <AlertTriangle className="size-2.5" /> Critical
          </Badge>
        )
      case "HIGH":
        return (
          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-semibold gap-0.5">
            <AlertCircle className="size-2.5" /> High Risk
          </Badge>
        )
      case "MEDIUM":
        return (
          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-border text-muted-foreground">
            Medium
          </Badge>
        )
      default:
        return null
    }
  }

  const renderAgeingBadge = (bucket: AgeingBucket, days: number) => {
    let colorClass = "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
    if (bucket === "16-30") colorClass = "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300"
    if (bucket === "31-60") colorClass = "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300"
    if (bucket === "60+") colorClass = "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300"

    return (
      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-4 font-mono font-medium ${colorClass}`}>
        {days}d ({bucket})
      </Badge>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search name, phone, area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-9 bg-background"
          />
        </div>

        {/* Area Filter */}
        <Select value={selectedArea} onValueChange={(val) => { if (val) setSelectedArea(val) }}>
          <SelectTrigger className="text-xs h-9 bg-background">
            <SelectValue placeholder="All Delivery Areas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Delivery Areas ({areas.length})</SelectItem>
            {areas.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Ageing Bucket Filter */}
        <Select value={selectedBucket} onValueChange={(val) => { if (val) setSelectedBucket(val) }}>
          <SelectTrigger className="text-xs h-9 bg-background">
            <SelectValue placeholder="All Ageing Buckets" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Ageing Buckets</SelectItem>
            <SelectItem value="0-15">0-15 Days (Current)</SelectItem>
            <SelectItem value="16-30">16-30 Days (Due)</SelectItem>
            <SelectItem value="31-60">31-60 Days (Overdue)</SelectItem>
            <SelectItem value="60+">60+ Days (Critical)</SelectItem>
          </SelectContent>
        </Select>

        {/* Min Amount Filter */}
        <Select value={minAmount} onValueChange={(val) => { if (val) setMinAmount(val) }}>
          <SelectTrigger className="text-xs h-9 bg-background">
            <SelectValue placeholder="Minimum Pending Due" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Any Pending Amount</SelectItem>
            <SelectItem value="500">Min ₹500+</SelectItem>
            <SelectItem value="2000">Min ₹2,000+</SelectItem>
            <SelectItem value="5000">Min ₹5,000+</SelectItem>
            <SelectItem value="10000">Min ₹10,000+ (High Value)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Dues Table */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead
                  className="font-semibold cursor-pointer select-none"
                  onClick={() => toggleSort("name")}
                >
                  <div className="flex items-center gap-1">
                    <span>Customer</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead className="text-right font-semibold">Billed (₹)</TableHead>
                <TableHead className="text-right font-semibold">Paid (₹)</TableHead>
                <TableHead
                  className="text-right font-semibold cursor-pointer select-none text-rose-600 dark:text-rose-400"
                  onClick={() => toggleSort("pending")}
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Pending Due (₹)</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead
                  className="text-center font-semibold cursor-pointer select-none"
                  onClick={() => toggleSort("overdue")}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Overdue</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>
                <TableHead className="font-semibold">Last Payment</TableHead>
                <TableHead className="font-semibold">Last Reminder</TableHead>
                <TableHead className="text-right font-semibold pr-4 w-48 sticky right-0 bg-muted/95 backdrop-blur-xs z-10 border-l border-border/60 shadow-xs">
                  Actions / जमा करा
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedDues.length > 0 ? (
                sortedDues.map((row) => {
                  const waMsg = generateWhatsAppReminderMessage({
                    customerName: row.name,
                    dairyName,
                    monthKey,
                    openingBalance: row.openingBalance,
                    totalBilled: row.totalBilled,
                    totalPaid: row.totalPaid,
                    closingBalance: row.pendingBalance,
                    upiId: upiId || undefined,
                    language: row.language,
                  })

                  return (
                    <TableRow key={row.customerId} className="hover:bg-muted/40 transition-colors">
                      {/* Customer Info */}
                      <TableCell className="font-medium">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Link
                              href={`/monthly-khata/${row.customerId}?month=${monthKey}`}
                              className="font-semibold text-foreground hover:text-primary transition-colors text-xs"
                            >
                              {row.name}
                            </Link>
                            {renderRiskBadge(row.riskLevel)}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {row.phone} {row.area ? `• ${row.area}` : ""}
                          </div>
                        </div>
                      </TableCell>

                      {/* Billed */}
                      <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                        {formatINR(row.totalBilled, { showPaise: false })}
                      </TableCell>

                      {/* Paid */}
                      <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {row.totalPaid > 0 ? formatINR(row.totalPaid, { showPaise: false }) : "-"}
                      </TableCell>

                      {/* Pending Due */}
                      <TableCell className="text-right font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">
                        {formatINR(row.pendingBalance, { showPaise: false })}
                      </TableCell>

                      {/* Days Overdue */}
                      <TableCell className="text-center">
                        {renderAgeingBadge(row.ageingBucket, row.daysOverdue)}
                      </TableCell>

                      {/* Last Payment */}
                      <TableCell className="text-muted-foreground">
                        {row.lastPaymentDate ? (
                          <div className="space-y-0.5 font-mono">
                            <span className="text-foreground block">
                              {formatDisplayDate(row.lastPaymentDate)}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatINR(row.lastPaymentAmount || 0, { showPaise: false })} ({row.lastPaymentMode})
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/70">No payments</span>
                        )}
                      </TableCell>

                      {/* Last Reminder */}
                      <TableCell className="text-muted-foreground">
                        {row.lastReminderSentAt ? (
                          <div className="space-y-0.5 font-mono">
                            <span className="text-foreground block">
                              {formatDisplayDate(row.lastReminderSentAt)}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              via {row.lastReminderChannel}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/70">Not sent</span>
                        )}
                      </TableCell>

                      {/* Actions (Sticky right column) */}
                      <TableCell className="text-right pr-4 sticky right-0 bg-card/95 backdrop-blur-xs z-10 border-l border-border/40 shadow-xs">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Settle Payment (Prominent Green) */}
                          <PaymentDialog
                            customerId={row.customerId}
                            customerName={row.name}
                            monthKey={monthKey}
                            pendingBalancePaise={row.pendingBalance}
                            onPaymentRecorded={(amountPaise) => handlePaymentRecorded(row.customerId, amountPaise)}
                            onSuccess={onPaymentSuccess}
                            trigger={
                              <Button
                                size="sm"
                                className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-semibold shadow-xs cursor-pointer"
                                title="Settle Payment (रक्कम जमा करा)"
                              >
                                <CreditCard className="size-3.5" />
                                <span>Settle (जमा)</span>
                              </Button>
                            }
                          />

                          {/* Customer Timeline */}
                          <CustomerPendingTimelineDialog
                            customer={row}
                            monthKey={monthKey}
                            onPaymentSuccess={onPaymentSuccess}
                          />

                          {/* Reminder Dialog */}
                          <SingleReminderDialog
                            customer={row}
                            monthKey={monthKey}
                            defaultMessage={waMsg}
                            onSuccess={onPaymentSuccess}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                    <CheckCircle2 className="size-8 mx-auto mb-2 text-emerald-500 opacity-60" />
                    <p className="text-sm font-medium text-foreground">No Pending Dues Matching Filters</p>
                    <p className="text-xs">All accounts in this criteria have settled their balances.</p>
                  </TableCell>
                </TableRow>
              )}

              {/* Totals Row */}
              {sortedDues.length > 0 && (
                <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
                  <TableCell className="font-bold">
                    TOTAL PENDING ({sortedDues.length} customers)
                  </TableCell>
                  <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                    {formatINR(totals.billed, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                    {formatINR(totals.paid, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">
                    {formatINR(totals.pending, { showPaise: false })}
                  </TableCell>
                  <TableCell colSpan={3} className="text-right pr-4 text-xs font-normal text-muted-foreground">
                    Avg due: {formatINR(Math.round(totals.pending / sortedDues.length))} / account
                  </TableCell>
                  <TableCell className="text-right pr-4 sticky right-0 bg-muted/95 backdrop-blur-xs z-10 border-l border-border/40 shadow-xs text-xs font-bold text-foreground">
                    Total: {formatINR(totals.pending, { showPaise: false })}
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
