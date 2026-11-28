"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Download,
  BookOpen,
  BarChart3,
  Send,
} from "lucide-react"
import { subDays, addDays, parseISO, format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { todayIST, monthKeyIST } from "@/lib/dates"
import { DailyLedgerContextCards } from "./daily-ledger-context-card"
import { DailyLedgerForm } from "./daily-ledger-form"
import { MonthLedgerCharts } from "./month-ledger-charts"
import { MonthLedgerTable } from "./month-ledger-table"
import { exportMonthLedgerCSV } from "./month-csv-export"
import type { DailyLedgerContext, MonthLedgerData } from "@/server/queries/ledger"

interface DailyLedgerViewProps {
  initialDate: string
  initialMonth: string
  initialTab?: string
  dailyContext: DailyLedgerContext
  monthData: MonthLedgerData
}

export function DailyLedgerView({
  initialDate,
  initialMonth,
  initialTab = "day",
  dailyContext,
  monthData,
}: DailyLedgerViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [activeTab, setActiveTab] = useState<string>(
    searchParams.get("tab") || initialTab
  )
  const [selectedDate, setSelectedDate] = useState<string>(initialDate)
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth)

  // Navigate to date
  const navigateToDate = (newDate: string) => {
    setSelectedDate(newDate)
    const newMonth = monthKeyIST(newDate)
    setSelectedMonth(newMonth)
    const params = new URLSearchParams()
    params.set("date", newDate)
    params.set("month", newMonth)
    params.set("tab", "day")
    router.push(`?${params.toString()}`)
  }

  // Navigate to month
  const navigateToMonth = (newMonth: string) => {
    setSelectedMonth(newMonth)
    const params = new URLSearchParams()
    params.set("date", selectedDate)
    params.set("month", newMonth)
    params.set("tab", "month")
    router.push(`?${params.toString()}`)
  }

  // Day step handlers
  const handlePrevDay = () => {
    try {
      const parsed = parseISO(selectedDate)
      const prev = format(subDays(parsed, 1), "yyyy-MM-dd")
      navigateToDate(prev)
    } catch {
      // fallback
    }
  }

  const handleNextDay = () => {
    try {
      const parsed = parseISO(selectedDate)
      const next = format(addDays(parsed, 1), "yyyy-MM-dd")
      navigateToDate(next)
    } catch {
      // fallback
    }
  }

  const handleToday = () => {
    navigateToDate(todayIST())
  }

  // Month step handlers
  const handlePrevMonth = () => {
    try {
      const [yearStr, monthStr] = selectedMonth.split("-")
      let year = parseInt(yearStr, 10)
      let month = parseInt(monthStr, 10) - 1
      if (month < 1) {
        month = 12
        year -= 1
      }
      const prevMonth = `${year}-${month.toString().padStart(2, "0")}`
      navigateToMonth(prevMonth)
    } catch {
      // fallback
    }
  }

  const handleNextMonth = () => {
    try {
      const [yearStr, monthStr] = selectedMonth.split("-")
      let year = parseInt(yearStr, 10)
      let month = parseInt(monthStr, 10) + 1
      if (month > 12) {
        month = 1
        year += 1
      }
      const nextMonth = `${year}-${month.toString().padStart(2, "0")}`
      navigateToMonth(nextMonth)
    } catch {
      // fallback
    }
  }

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    const params = new URLSearchParams()
    params.set("date", selectedDate)
    params.set("month", selectedMonth)
    params.set("tab", tab)
    router.push(`?${params.toString()}`)
  }

  const handleExportCSV = () => {
    exportMonthLedgerCSV(monthData)
  }

  const handleSelectDayFromMonth = (dayDate: string) => {
    navigateToDate(dayDate)
    setActiveTab("day")
  }

  const isToday = selectedDate === todayIST()

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card p-3 rounded-xl border border-border shadow-xs">
        {/* Left: Tab Selector */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full sm:w-auto">
          <TabsList className="grid grid-cols-2 w-full sm:w-72">
            <TabsTrigger value="day" className="gap-1.5 text-xs">
              <BookOpen className="size-3.5" />
              <span>Day Entry</span>
            </TabsTrigger>
            <TabsTrigger value="month" className="gap-1.5 text-xs">
              <BarChart3 className="size-3.5" />
              <span>Month Overview</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Right: Date or Month Navigation */}
        {activeTab === "day" ? (
          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevDay}
                className="h-9 w-9 p-0"
                title="Previous Day"
              >
                <ChevronLeft className="size-4" />
              </Button>

              <div className="relative">
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) navigateToDate(e.target.value)
                  }}
                  className="h-9 w-40 text-xs font-medium pl-8 bg-background"
                />
                <CalendarIcon className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleNextDay}
                className="h-9 w-9 p-0"
                title="Next Day"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>

            <Button
              variant={isToday ? "secondary" : "default"}
              size="sm"
              onClick={handleToday}
              className="h-9 text-xs font-medium px-3"
            >
              Today
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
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
                className="h-9 w-36 text-xs font-medium bg-background"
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

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 h-9 text-xs font-medium bg-background shadow-xs hover:bg-muted"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        )}
      </div>

      {/* Main Tab Content */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        {/* TAB 1: Day Entry & Computed Context */}
        <TabsContent value="day" className="space-y-6 mt-0">
          {/* Financial Relation Banner */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-1">
              <span className="font-bold text-sm text-foreground block">
                दैनिक हिशोब आणि भविष्यातील येणे बाकी (Daily Income & Future Receivables)
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                आज मिळालेली रोख, UPI व कार्ड कमाई येथे नोंदवा. ग्राहकांचे चालू महिन्याचे मासिक बिल व भविष्यातील येणे बाकी (Pending Amount) पाहण्यासाठी खातावही उघडा.
              </p>
            </div>

            <Button asChild size="sm" variant="outline" className="text-xs h-9 gap-1.5 shrink-0 border-primary/30 text-primary hover:bg-primary/10">
              <Link href="/khata">
                <span>Customer Khata (खातावही पहा)</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          {/* Computed Context 4 StatCards */}
          <DailyLedgerContextCards context={dailyContext} />

          {/* Mobile-Friendly Zod-Validated Entry Form */}
          <DailyLedgerForm
            key={selectedDate} // Re-mount when date changes so default values load cleanly
            date={selectedDate}
            initialLedger={dailyContext.ledger}
            totalBilledFromOrders={dailyContext.totalBilled}
            onSaveSuccess={() => router.refresh()}
          />
        </TabsContent>

        {/* TAB 2: Month View, Recharts & Ledger Table */}
        <TabsContent value="month" className="space-y-6 mt-0">
          {/* Recharts Analytics: Collections vs Stock & Donut Split */}
          <MonthLedgerCharts data={monthData} />

          {/* Month Ledger Table with Totals */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Month Ledger Days ({selectedMonth})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Complete day-by-day record of stock purchases, collections, order billings, and net cashflow
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                className="gap-1.5 text-xs h-8"
              >
                <Download className="size-3.5" />
                <span>Export CSV</span>
              </Button>
            </div>

            <MonthLedgerTable
              data={monthData}
              onSelectDay={handleSelectDayFromMonth}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
