"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Receipt,
  Wallet,
  AlertTriangle,
  Lock,
  Unlock,
  Send,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { formatINR } from "@/lib/money"
import { getPreviousMonthKey, getNextMonthKey } from "@/lib/khata"
import { MonthCloseDialog } from "./month-close-dialog"
import { MonthlyKhataTable } from "./monthly-khata-table"
import type { MonthKhataPayload } from "@/server/queries/khata"

interface MonthlyKhataViewProps {
  initialPayload: MonthKhataPayload
}

export function MonthlyKhataView({ initialPayload }: MonthlyKhataViewProps) {
  const router = useRouter()
  const { monthKey, isMonthClosed, customers, totals } = initialPayload

  const [selectedMonth, setSelectedMonth] = useState(monthKey)

  const navigateToMonth = (newMonth: string) => {
    setSelectedMonth(newMonth)
    router.push(`/monthly-khata?month=${newMonth}`)
  }

  const handlePrevMonth = () => {
    const prev = getPreviousMonthKey(selectedMonth)
    navigateToMonth(prev)
  }

  const handleNextMonth = () => {
    const next = getNextMonthKey(selectedMonth)
    navigateToMonth(next)
  }

  const [year, month] = selectedMonth.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(month, 10) - 1] || selectedMonth
  const monthTitle = `${monthName} ${year}`

  return (
    <div className="space-y-6">
      {/* Month Navigation & Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card p-3.5 rounded-xl border border-border shadow-xs">
        {/* Left: Month Selector & Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevMonth}
              className="h-9 w-9 p-0"
              title="Previous Month"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) navigateToMonth(e.target.value)
              }}
              className="h-9 w-36 text-xs font-semibold bg-background"
            />

            <Button
              variant="outline"
              size="sm"
              onClick={handleNextMonth}
              className="h-9 w-9 p-0"
              title="Next Month"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-foreground">{monthTitle}</span>
            {isMonthClosed ? (
              <Badge variant="outline" className="text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-xs gap-1 py-0.5">
                <Lock className="size-3" /> Month Closed
              </Badge>
            ) : (
              <Badge variant="outline" className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-xs gap-1 py-0.5">
                <Unlock className="size-3" /> Open for Billing
              </Badge>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 justify-end">
          <MonthCloseDialog
            monthKey={selectedMonth}
            isMonthClosed={isMonthClosed}
            totalCustomers={customers.length}
            onSuccess={() => router.refresh()}
          />
        </div>
      </div>

      {/* 4 Summary StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Total Billed */}
        <Card className="border-border shadow-xs hover:border-primary/40 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Total Billed This Month</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                <Receipt className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
                {formatINR(totals.totalBilled)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Sum of all customer deliveries in {monthName}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 2. Total Collected */}
        <Card className="border-border shadow-xs hover:border-emerald-500/40 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Collections Received</span>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <Wallet className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {formatINR(totals.totalPaid + totals.totalAdvance)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Payments: {formatINR(totals.totalPaid, { showPaise: false })} {totals.totalAdvance > 0 ? `• Advance: ${formatINR(totals.totalAdvance, { showPaise: false })}` : ""}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 3. Total Pending Due */}
        <Card className="border-border shadow-xs hover:border-rose-500/40 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Pending Receivables</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                <AlertTriangle className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {formatINR(totals.totalPending)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Carried forward dues from unpaid accounts
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 4. Accounts Overview */}
        <Card className="border-border shadow-xs hover:border-border transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Accounts Status</span>
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
                <IndianRupee className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-foreground">
                {totals.totalCustomers} <span className="text-xs font-normal text-muted-foreground">customers</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  {totals.countPaid} Paid
                </span>
                <span>•</span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {totals.countPartial} Partial
                </span>
                <span>•</span>
                <span className="text-rose-600 dark:text-rose-400 font-medium">
                  {totals.countUnpaid} Unpaid
                </span>
                {totals.countCredit > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-purple-600 dark:text-purple-400 font-medium">
                      {totals.countCredit} Credit
                    </span>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dairy Financial Balance & Relation Banner (डेअरी ताळेबंद व थकबाकी संबंध) */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-foreground">
              डेअरी ताळेबंद व मासिक हिशोब (Dairy Monthly Financial Balance)
            </span>
            <Badge variant="secondary" className="text-[11px] font-mono">
              {monthTitle}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            या महिन्यातील डेअरीचे एकूण ग्राहकांचे बिल <strong className="text-blue-600 dark:text-blue-400">{formatINR(totals.totalBilled)}</strong> असून, ग्राहकांकडून चालू/मागील महिन्यांची येणे बाकी (Pending Amount to Receive in Future) <strong className="text-rose-600 dark:text-rose-400">{formatINR(totals.totalPending)}</strong> शिल्लक आहे.
          </p>
        </div>

        <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9 shrink-0 shadow-xs">
          <Link href="/dues">
            <Send className="size-3.5 mr-1.5" />
            <span>Send Reminders (थकबाकीदारांना मेसेज पाठवा)</span>
          </Link>
        </Button>
      </div>

      {/* Customers Monthly Khata Table */}
      <MonthlyKhataTable
        customers={customers}
        monthKey={selectedMonth}
        isMonthClosed={isMonthClosed}
        onRefresh={() => router.refresh()}
      />
    </div>
  )
}
