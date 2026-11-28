"use client"

import { useState, useMemo, useEffect, useTransition } from "react"
import Link from "next/link"
import {
  Search,
  Receipt,
  FileText,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowUpDown,
  Save,
  Download,
  Loader2,
  Share2,
  Table as TableIcon,
  HelpCircle,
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
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money"
import { PaymentDialog } from "./payment-dialog"
import { SingleReminderDialog } from "@/components/dues/single-reminder-dialog"
import {
  saveCustomerKhataRowAction,
  batchSaveCustomerKhataAction,
} from "@/server/actions/khata"
import { toast } from "sonner"
import type { CustomerKhataRow } from "@/server/queries/khata"
import type { KhataStatus } from "@/lib/khata"

interface MonthlyKhataTableProps {
  customers: CustomerKhataRow[]
  monthKey: string
  isMonthClosed?: boolean
  onRefresh?: () => void
}

interface RowEditState {
  totalBilledRupees: number
  advancePaidRupees: number
  totalPaidRupees: number
  isDirty: boolean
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
  const [isPending, startTransition] = useTransition()
  const [savingRowId, setSavingRowId] = useState<string | null>(null)

  // Local editable spreadsheet state: customerId -> RowEditState
  const [editState, setEditState] = useState<Record<string, RowEditState>>(() => {
    const map: Record<string, RowEditState> = {}
    for (const c of customers) {
      map[c.customerId] = {
        totalBilledRupees: paiseToRupees(c.totalBilled),
        advancePaidRupees: paiseToRupees(c.advancePaid),
        totalPaidRupees: paiseToRupees(c.totalPaid),
        isDirty: false,
      }
    }
    return map
  })

  // Synchronize editState when customers prop updates from server (e.g. after refresh/close)
  useEffect(() => {
    setEditState((prev) => {
      const next: Record<string, RowEditState> = {}
      for (const c of customers) {
        if (prev[c.customerId]?.isDirty) {
          next[c.customerId] = prev[c.customerId]
        } else {
          next[c.customerId] = {
            totalBilledRupees: paiseToRupees(c.totalBilled),
            advancePaidRupees: paiseToRupees(c.advancePaid),
            totalPaidRupees: paiseToRupees(c.totalPaid),
            isDirty: false,
          }
        }
      }
      return next
    })
  }, [customers])

  // Instant optimistic update when a payment is recorded
  const handlePaymentRecorded = (customerId: string, amountPaise: number) => {
    setEditState((prev) => {
      const current = prev[customerId] || {
        totalBilledRupees: 0,
        advancePaidRupees: 0,
        totalPaidRupees: 0,
        isDirty: false,
      }
      return {
        ...prev,
        [customerId]: {
          ...current,
          totalPaidRupees: current.totalPaidRupees + paiseToRupees(amountPaise),
          isDirty: false,
        },
      }
    })
  }

  // Handle cell change for a customer
  const handleCellChange = (
    customerId: string,
    field: "totalBilledRupees" | "advancePaidRupees" | "totalPaidRupees",
    val: string
  ) => {
    const num = parseFloat(val)
    const validNum = isNaN(num) || num < 0 ? 0 : num

    setEditState((prev) => {
      const current = prev[customerId] || {
        totalBilledRupees: 0,
        advancePaidRupees: 0,
        totalPaidRupees: 0,
        isDirty: false,
      }
      return {
        ...prev,
        [customerId]: {
          ...current,
          [field]: validNum,
          isDirty: true,
        },
      }
    })
  }

  // Calculate live closing balance for a customer
  const getLiveClosingBalance = (c: CustomerKhataRow): number => {
    const state = editState[c.customerId]
    if (!state) return c.closingBalance

    const billedPaise = rupeesToPaise(state.totalBilledRupees)
    const advancePaise = rupeesToPaise(state.advancePaidRupees)
    const paidPaise = rupeesToPaise(state.totalPaidRupees)

    return c.openingBalance + billedPaise - advancePaise - paidPaise
  }

  // Save single customer row
  const handleSaveRow = (c: CustomerKhataRow) => {
    const state = editState[c.customerId]
    if (!state) return

    setSavingRowId(c.customerId)
    startTransition(async () => {
      const res = await saveCustomerKhataRowAction({
        customerId: c.customerId,
        month: monthKey,
        totalBilled: rupeesToPaise(state.totalBilledRupees),
        advancePaid: rupeesToPaise(state.advancePaidRupees),
        totalPaid: rupeesToPaise(state.totalPaidRupees),
        openingBalance: c.openingBalance,
      })

      setSavingRowId(null)

      if (res.ok) {
        setEditState((prev) => ({
          ...prev,
          [c.customerId]: {
            ...prev[c.customerId],
            isDirty: false,
          },
        }))
        toast.success(`Saved khata for ${c.name}`)
        onRefresh?.()
      } else {
        toast.error(`Failed to save khata for ${c.name}`, { description: res.error })
      }
    })
  }

  // Save all changed rows in batch
  const dirtyCount = useMemo(() => {
    return Object.values(editState).filter((s) => s.isDirty).length
  }, [editState])

  const handleSaveAllChanges = () => {
    if (dirtyCount === 0) return

    startTransition(async () => {
      const rowsPayload = customers.map((c) => {
        const state = editState[c.customerId]
        return {
          customerId: c.customerId,
          month: monthKey,
          totalBilled: state ? rupeesToPaise(state.totalBilledRupees) : c.totalBilled,
          advancePaid: state ? rupeesToPaise(state.advancePaidRupees) : c.advancePaid,
          totalPaid: state ? rupeesToPaise(state.totalPaidRupees) : c.totalPaid,
          openingBalance: c.openingBalance,
        }
      })

      const res = await batchSaveCustomerKhataAction({
        month: monthKey,
        rows: rowsPayload,
      })

      if (res.ok) {
        setEditState((prev) => {
          const next = { ...prev }
          for (const k of Object.keys(next)) {
            next[k] = { ...next[k], isDirty: false }
          }
          return next
        })
        toast.success(`Saved all changes for ${res.data.updatedCount} customers!`, {
          description: "All monthly bills, advance, and pending dues updated.",
        })
        onRefresh?.()
      } else {
        toast.error("Failed to batch save khata changes", { description: res.error })
      }
    })
  }

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      "Customer Name",
      "Phone",
      "Area",
      "Opening Balance (Rs)",
      "Monthly Bill (Rs)",
      "Advance Paid (Rs)",
      "Total Paid (Rs)",
      "Pending Balance (Rs)",
      "Status",
    ]
    const rows = sortedCustomers.map((c) => {
      const state = editState[c.customerId]
      const billed = state ? state.totalBilledRupees : paiseToRupees(c.totalBilled)
      const advance = state ? state.advancePaidRupees : paiseToRupees(c.advancePaid)
      const paid = state ? state.totalPaidRupees : paiseToRupees(c.totalPaid)
      const closing = paiseToRupees(getLiveClosingBalance(c))

      return [
        `"${c.name}"`,
        `"${c.phone}"`,
        `"${c.area || ""}"`,
        paiseToRupees(c.openingBalance),
        billed,
        advance,
        paid,
        closing,
        c.status,
      ].join(",")
    })

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `DairyBook_Khata_${monthKey}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("Khata spreadsheet exported to CSV!")
  }

  // Filter customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((cust) => {
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchesName = cust.name.toLowerCase().includes(q)
        const matchesPhone = cust.phone.toLowerCase().includes(q)
        const matchesArea = cust.area?.toLowerCase().includes(q) || false
        if (!matchesName && !matchesPhone && !matchesArea) return false
      }

      if (statusFilter !== "ALL") {
        const closing = getLiveClosingBalance(cust)
        if (statusFilter === "UNPAID" && closing <= 0) return false
        if (statusFilter === "PAID" && closing !== 0) return false
        if (statusFilter === "CREDIT" && closing >= 0) return false
      }

      return true
    })
  }, [customers, search, statusFilter, editState])

  // Sort customers
  const sortedCustomers = useMemo(() => {
    return [...filteredCustomers].sort((a, b) => {
      let cmp = 0
      if (sortBy === "name") {
        cmp = a.name.localeCompare(b.name)
      } else if (sortBy === "billed") {
        const bA = editState[a.customerId]?.totalBilledRupees || 0
        const bB = editState[b.customerId]?.totalBilledRupees || 0
        cmp = bA - bB
      } else if (sortBy === "closing") {
        cmp = getLiveClosingBalance(a) - getLiveClosingBalance(b)
      }
      return sortOrder === "asc" ? cmp : -cmp
    })
  }, [filteredCustomers, sortBy, sortOrder, editState])

  // Filtered Totals
  const filteredTotals = useMemo(() => {
    let opening = 0
    let billed = 0
    let advance = 0
    let paid = 0
    let pending = 0
    let credit = 0

    for (const c of filteredCustomers) {
      const state = editState[c.customerId]
      const bPaise = state ? rupeesToPaise(state.totalBilledRupees) : c.totalBilled
      const aPaise = state ? rupeesToPaise(state.advancePaidRupees) : c.advancePaid
      const pPaise = state ? rupeesToPaise(state.totalPaidRupees) : c.totalPaid
      const closing = c.openingBalance + bPaise - aPaise - pPaise

      opening += c.openingBalance
      billed += bPaise
      advance += aPaise
      paid += pPaise

      if (closing > 0) {
        pending += closing
      } else if (closing < 0) {
        credit += Math.abs(closing)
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
  }, [filteredCustomers, editState])

  const toggleSort = (col: "name" | "billed" | "closing") => {
    if (sortBy === col) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(col)
      setSortOrder(col === "name" ? "asc" : "desc")
    }
  }

  // Aggregate counts for Unpaid (Pending Dues) vs Paid All List
  const listStats = useMemo(() => {
    let unpaidCount = 0
    let unpaidTotal = 0
    let paidCount = 0
    let paidTotal = 0
    let creditCount = 0

    for (const c of customers) {
      const closing = getLiveClosingBalance(c)
      const state = editState[c.customerId]
      const paidPaise = state ? rupeesToPaise(state.totalPaidRupees) : c.totalPaid

      if (closing > 0) {
        unpaidCount++
        unpaidTotal += closing
      } else if (closing === 0) {
        paidCount++
        paidTotal += paidPaise
      } else {
        creditCount++
      }
    }

    return {
      total: customers.length,
      unpaidCount,
      unpaidTotal,
      paidCount,
      paidTotal,
      creditCount,
    }
  }, [customers, editState])

  return (
    <div className="space-y-4">
      {/* List Filter Tabs: All, Unpaid (Pending Dues), Paid All (Fully Paid), Advance */}
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            statusFilter === "ALL"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-muted/70 hover:bg-muted text-muted-foreground"
          }`}
        >
          <span>All Accounts (सर्व ग्राहक)</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-background/50">
            {listStats.total}
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("UNPAID")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            statusFilter === "UNPAID"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900"
          }`}
        >
          <AlertCircle className="size-3.5" />
          <span>Pending Dues (बाकी यादी / Unpaid List)</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-white/20 text-current font-mono">
            {listStats.unpaidCount} • {formatINR(listStats.unpaidTotal, { showPaise: false })}
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("PAID")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            statusFilter === "PAID"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900"
          }`}
        >
          <CheckCircle2 className="size-3.5" />
          <span>Fully Paid (जमा यादी / Paid All List)</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-white/20 text-current font-mono">
            {listStats.paidCount}
          </Badge>
        </button>

        {listStats.creditCount > 0 && (
          <button
            type="button"
            onClick={() => setStatusFilter("CREDIT")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              statusFilter === "CREDIT"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900"
            }`}
          >
            <Sparkles className="size-3.5" />
            <span>Advance (जमा ॲडव्हान्स)</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-white/20 text-current font-mono">
              {listStats.creditCount}
            </Badge>
          </button>
        )}
      </div>

      {/* Excel Sheet Controls & Action Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search & Status Filter */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search customer (नाव, फोन, परिसर)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 text-xs h-9 bg-background"
            />
          </div>

          <Select value={statusFilter} onValueChange={(val) => { if (val) setStatusFilter(val) }}>
            <SelectTrigger className="w-36 text-xs h-9 bg-background">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Accounts ({customers.length})</SelectItem>
              <SelectItem value="UNPAID">Unpaid / बाकी</SelectItem>
              <SelectItem value="PAID">Paid / निरंक</SelectItem>
              <SelectItem value="CREDIT">Advance / जमा</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 justify-end flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="text-xs h-9 gap-1.5 shadow-xs"
          >
            <Download className="size-3.5" />
            <span>Export Excel</span>
          </Button>

          <Button
            size="sm"
            onClick={handleSaveAllChanges}
            disabled={isPending || dirtyCount === 0 || isMonthClosed}
            className={`text-xs h-9 gap-1.5 font-semibold shadow-xs ${
              dirtyCount > 0
                ? "bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving Sheet...</span>
              </>
            ) : (
              <>
                <Save className="size-3.5" />
                <span>
                  {dirtyCount > 0
                    ? `Save All Changes (${dirtyCount} बदल जतन करा)`
                    : "Save All Changes (सर्व बदल जतन)"}
                </span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Helpful Excel Banner */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-3.5 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TableIcon className="size-4 text-primary shrink-0" />
          <span className="text-foreground">
            <strong>Simple Excel Khata Mode:</strong> Type the monthly bill or advance directly in each customer cell. Pending amount auto-calculates instantly!
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
          {dirtyCount > 0 ? (
            <strong className="text-emerald-600">● {dirtyCount} unsaved customer edits</strong>
          ) : (
            "All records saved"
          )}
        </span>
      </div>

      {/* Excel Sheet Table Container */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="text-xs">
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead className="font-semibold cursor-pointer select-none min-w-[200px]" onClick={() => toggleSort("name")}>
                  <div className="flex items-center gap-1">
                    <span>Customer (ग्राहक नाव व फोन)</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>

                <TableHead className="font-semibold w-24">Area (परिसर)</TableHead>

                <TableHead className="text-right font-semibold w-28">
                  Old Due (मागील बाकी ₹)
                </TableHead>

                <TableHead className="text-center font-semibold w-36 cursor-pointer select-none bg-blue-50/60 dark:bg-blue-950/20" onClick={() => toggleSort("billed")}>
                  <div className="flex items-center justify-center gap-1 text-blue-700 dark:text-blue-300">
                    <span>Monthly Bill (चालू बिल ₹)</span>
                    <ArrowUpDown className="size-3" />
                  </div>
                </TableHead>

                <TableHead className="text-center font-semibold w-32 bg-amber-50/60 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300">
                  Advance (जमा ॲडव्हान्स ₹)
                </TableHead>

                <TableHead className="text-center font-semibold w-36 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300">
                  Paid (इतर जमा ₹)
                </TableHead>

                <TableHead className="text-right font-semibold w-32 cursor-pointer select-none pr-3" onClick={() => toggleSort("closing")}>
                  <div className="flex items-center justify-end gap-1">
                    <span>Net Due (एकूण येणे बाकी ₹)</span>
                    <ArrowUpDown className="size-3 text-muted-foreground" />
                  </div>
                </TableHead>

                <TableHead className="text-center font-semibold w-24">Status (स्थिती)</TableHead>
                <TableHead className="text-right font-semibold pr-3 w-48 sticky right-0 bg-muted/95 backdrop-blur-xs z-10 border-l border-border/60 shadow-xs">
                  Actions / जमा करा
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCustomers.length > 0 ? (
                sortedCustomers.map((c) => {
                  const state = editState[c.customerId] || {
                    totalBilledRupees: paiseToRupees(c.totalBilled),
                    advancePaidRupees: paiseToRupees(c.advancePaid),
                    totalPaidRupees: paiseToRupees(c.totalPaid),
                    isDirty: false,
                  }

                  const liveClosing = getLiveClosingBalance(c)
                  const isCredit = liveClosing < 0
                  const isZero = liveClosing === 0
                  const isSavingThis = savingRowId === c.customerId

                  // Helper for reminder message
                  const reminderMessage = `नमस्कार ${c.name}, ${monthKey} महिन्याचे आपले दुधाचे एकूण बिल ${formatINR(rupeesToPaise(state.totalBilledRupees))} असून येणे बाकी ${formatINR(liveClosing)} शिल्लक आहे. कृपया लवकरात लवकर जमा करावे. धन्यवाद!`

                  return (
                    <TableRow
                      key={c.customerId}
                      className={state.isDirty ? "bg-amber-50/30 dark:bg-amber-950/10 hover:bg-amber-50/50" : "hover:bg-muted/40 transition-colors"}
                    >
                      {/* Customer Info */}
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-1.5">
                          {state.isDirty && (
                            <span className="size-2 rounded-full bg-amber-500 shrink-0" title="Unsaved changes" />
                          )}
                          <Link
                            href={`/monthly-khata/${c.customerId}?month=${monthKey}`}
                            className="hover:text-primary transition-colors block"
                          >
                            <div className="font-semibold text-foreground text-xs">{c.name}</div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {c.phone}
                            </div>
                          </Link>
                        </div>
                      </TableCell>

                      {/* Area */}
                      <TableCell className="text-muted-foreground text-[11px] truncate max-w-[100px]">
                        {c.area || "-"}
                      </TableCell>

                      {/* Opening Balance (Read-only) */}
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {formatINR(c.openingBalance, { showPaise: false })}
                      </TableCell>

                      {/* Monthly Bill Input (Rupees) */}
                      <TableCell className="text-center bg-blue-50/30 dark:bg-blue-950/10 p-1.5">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-blue-600 font-mono text-[11px]">₹</span>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            disabled={isMonthClosed}
                            value={state.totalBilledRupees === 0 ? "" : state.totalBilledRupees}
                            placeholder="0"
                            onChange={(e) =>
                              handleCellChange(c.customerId, "totalBilledRupees", e.target.value)
                            }
                            onBlur={() => handleSaveRow(c)}
                            className="w-24 text-right h-8 text-xs font-mono font-bold text-blue-700 dark:text-blue-300 bg-background"
                          />
                        </div>
                      </TableCell>

                      {/* Advance Paid Input (Rupees) */}
                      <TableCell className="text-center bg-amber-50/30 dark:bg-amber-950/10 p-1.5">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-amber-600 font-mono text-[11px]">₹</span>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            disabled={isMonthClosed}
                            value={state.advancePaidRupees === 0 ? "" : state.advancePaidRupees}
                            placeholder="0"
                            onChange={(e) =>
                              handleCellChange(c.customerId, "advancePaidRupees", e.target.value)
                            }
                            onBlur={() => handleSaveRow(c)}
                            className="w-20 text-right h-8 text-xs font-mono font-medium text-amber-700 dark:text-amber-300 bg-background"
                          />
                        </div>
                      </TableCell>

                      {/* Total Paid & Quick Settle */}
                      <TableCell className="text-center font-mono p-1.5 bg-emerald-50/20 dark:bg-emerald-950/10">
                        <div className="flex items-center justify-center gap-1.5">
                          {state.totalPaidRupees > 0 ? (
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              ₹{state.totalPaidRupees.toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-[11px]">-</span>
                          )}
                          <PaymentDialog
                            customerId={c.customerId}
                            customerName={c.name}
                            monthKey={monthKey}
                            pendingBalancePaise={liveClosing > 0 ? liveClosing : 0}
                            isMonthClosed={isMonthClosed}
                            onPaymentRecorded={(amountPaise) => handlePaymentRecorded(c.customerId, amountPaise)}
                            onSuccess={onRefresh}
                            trigger={
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isMonthClosed}
                                className="h-6 px-1.5 text-[10px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 gap-1 font-semibold shadow-2xs cursor-pointer"
                                title="Record / Settle payment"
                              >
                                <Banknote className="size-3 text-emerald-600" />
                                <span>{state.totalPaidRupees > 0 ? "+ Add" : "+ Settle"}</span>
                              </Button>
                            }
                          />
                        </div>
                      </TableCell>

                      {/* Net Due / Closing Balance (Auto-calculated!) */}
                      <TableCell className="text-right font-mono font-bold pr-3">
                        {isZero ? (
                          <span className="text-emerald-600 dark:text-emerald-400">₹0</span>
                        ) : isCredit ? (
                          <span className="text-purple-600 dark:text-purple-400" title="Credit / ॲडव्हान्स">
                            {formatINR(liveClosing, { showPaise: false })}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 text-sm">
                            {formatINR(liveClosing, { showPaise: false })}
                          </span>
                        )}
                      </TableCell>

                      {/* Status Chip */}
                      <TableCell className="text-center">
                        {isZero ? (
                          <Badge variant="outline" className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-[10px] px-1.5">
                            निरंक (Paid)
                          </Badge>
                        ) : isCredit ? (
                          <Badge variant="outline" className="text-purple-700 bg-purple-50 dark:bg-purple-950/40 border-purple-300 text-[10px] px-1.5">
                            ॲडव्हान्स
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="text-[10px] px-1.5">
                            बाकी (Due)
                          </Badge>
                        )}
                      </TableCell>

                      {/* Actions (Sticky right column) */}
                      <TableCell className="text-right pr-3 sticky right-0 bg-card/95 backdrop-blur-xs z-10 border-l border-border/40 shadow-xs">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Row Save button if dirty */}
                          {state.isDirty && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSaveRow(c)}
                              disabled={isSavingThis}
                              className="h-7 px-2 text-[11px] gap-1 text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                              title="Save row"
                            >
                              {isSavingThis ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Save className="size-3" />
                              )}
                              <span>Save</span>
                            </Button>
                          )}

                          {/* Quick Settle / Pay Button (Prominent Green) */}
                          <PaymentDialog
                            customerId={c.customerId}
                            customerName={c.name}
                            monthKey={monthKey}
                            pendingBalancePaise={liveClosing > 0 ? liveClosing : 0}
                            isMonthClosed={isMonthClosed}
                            onPaymentRecorded={(amountPaise) => handlePaymentRecorded(c.customerId, amountPaise)}
                            onSuccess={onRefresh}
                            trigger={
                              <Button
                                size="sm"
                                disabled={isMonthClosed}
                                className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-semibold shadow-xs cursor-pointer"
                                title="Settle Payment (रक्कम जमा करा)"
                              >
                                <CreditCard className="size-3.5" />
                                <span>Settle (जमा)</span>
                              </Button>
                            }
                          />

                          {/* WhatsApp Reminder (Sheet Drawer!) */}
                          {liveClosing > 0 && (
                            <SingleReminderDialog
                              customer={{
                                customerId: c.customerId,
                                name: c.name,
                                phone: c.phone,
                                area: c.area || null,
                                language: c.language,
                                pendingBalance: liveClosing,
                                daysOverdue: 0,
                                totalBilled: rupeesToPaise(state.totalBilledRupees),
                                totalPaid: rupeesToPaise(state.totalPaidRupees),
                                ageingBucket: "0-15",
                              }}
                              monthKey={monthKey}
                              defaultMessage={reminderMessage}
                              onSuccess={onRefresh}
                              trigger={
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-[11px] gap-1 text-emerald-700 border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
                                  title="Send WhatsApp Reminder"
                                >
                                  <Share2 className="size-3 text-emerald-600" />
                                  <span>WhatsApp</span>
                                </Button>
                              }
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    <Receipt className="size-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">No customers found</p>
                    <p className="text-xs">Adjust your search or filter to see customers</p>
                  </TableCell>
                </TableRow>
              )}

              {/* Excel Table Footer with Total */}
              {sortedCustomers.length > 0 && (
                <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
                  <TableCell className="font-bold">
                    TOTALS ({sortedCustomers.length} accounts)
                  </TableCell>
                  <TableCell>-</TableCell>
                  <TableCell className="text-right font-mono">
                    {formatINR(filteredTotals.opening, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-center font-mono text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/20">
                    {formatINR(filteredTotals.billed, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-center font-mono text-amber-600 dark:text-amber-400 bg-amber-50/40 dark:bg-amber-950/20">
                    {formatINR(filteredTotals.advance, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-center font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20">
                    {formatINR(filteredTotals.paid, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-rose-600 dark:text-rose-400 text-sm pr-3">
                    {formatINR(filteredTotals.pending, { showPaise: false })}
                  </TableCell>
                  <TableCell className="text-center text-xs font-semibold text-muted-foreground">
                    -
                  </TableCell>
                  <TableCell className="text-right pr-3 text-xs font-semibold text-muted-foreground sticky right-0 bg-muted/95 backdrop-blur-xs z-10 border-l border-border/40 shadow-xs">
                    Net: {formatINR(filteredTotals.net, { showPaise: false })}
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
