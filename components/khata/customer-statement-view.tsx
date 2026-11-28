"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Download,
  Share2,
  Receipt,
  CreditCard,
  Banknote,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  User,
  Phone,
  MapPin,
  Calendar,
  Package,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatINR } from "@/lib/money"
import { formatDisplayDate } from "@/lib/dates"
import {
  getPreviousMonthKey,
  getNextMonthKey,
  generateWhatsAppReminderMessage,
  buildWhatsAppLink,
  type KhataStatus,
} from "@/lib/khata"
import { generateCustomerKhataPDF } from "@/lib/pdf"
import { PaymentDialog } from "./payment-dialog"
import type { CustomerKhataStatementPayload } from "@/server/queries/khata"

interface CustomerStatementViewProps {
  payload: CustomerKhataStatementPayload
}

export function CustomerStatementView({ payload }: CustomerStatementViewProps) {
  const router = useRouter()
  const {
    customer,
    dairySettings,
    monthKey,
    isMonthClosed,
    openingBalance,
    totalBilled,
    advancePaid,
    totalPaid,
    closingBalance,
    status,
    statement,
    payments,
  } = payload

  const [selectedMonth, setSelectedMonth] = useState(monthKey)

  const [year, month] = selectedMonth.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthTitle = `${monthNames[parseInt(month, 10) - 1] || selectedMonth} ${year}`

  const navigateToMonth = (newMonth: string) => {
    setSelectedMonth(newMonth)
    router.push(`/monthly-khata/${customer.id}?month=${newMonth}`)
  }

  const handlePrevMonth = () => {
    const prev = getPreviousMonthKey(selectedMonth)
    navigateToMonth(prev)
  }

  const handleNextMonth = () => {
    const next = getNextMonthKey(selectedMonth)
    navigateToMonth(next)
  }

  const handleDownloadPDF = () => {
    generateCustomerKhataPDF(payload)
  }

  // Generate WhatsApp Message & Link
  const waMessage = generateWhatsAppReminderMessage({
    customerName: customer.name,
    dairyName: dairySettings.dairyName || "DairyBook",
    monthKey: selectedMonth,
    openingBalance,
    totalBilled,
    totalPaid: totalPaid + advancePaid,
    closingBalance,
    upiId: dairySettings.upiId || undefined,
    language: customer.language,
  })

  const waLink = buildWhatsAppLink(customer.phone, waMessage)

  const renderStatusBadge = (s: KhataStatus) => {
    switch (s) {
      case "PAID":
        return (
          <Badge variant="outline" className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-xs gap-1 py-0.5">
            <CheckCircle2 className="size-3.5" /> निरंक (Paid in Full)
          </Badge>
        )
      case "PARTIALLY_PAID":
        return (
          <Badge variant="outline" className="text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-xs gap-1 py-0.5">
            <Clock className="size-3.5" /> अंशतः बाकी (Partial)
          </Badge>
        )
      case "UNPAID":
        return (
          <Badge variant="destructive" className="text-xs gap-1 py-0.5">
            <AlertCircle className="size-3.5" /> बाकी (Unpaid)
          </Badge>
        )
      case "CREDIT":
        return (
          <Badge variant="outline" className="text-purple-700 bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-xs gap-1 py-0.5">
            <Sparkles className="size-3.5" /> जमा / ॲडव्हान्स (Credit)
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card: Back Link, Profile info, Month Navigation & Actions */}
      <Card className="border-border shadow-xs overflow-hidden">
        <CardContent className="p-5 space-y-4">
          {/* Top Bar with Back Link & Month Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
            <Button asChild variant="ghost" size="sm" className="gap-1.5 text-xs w-fit">
              <Link href={`/monthly-khata?month=${selectedMonth}`}>
                <ArrowLeft className="size-4" />
                <span>Back to Monthly Khata (मागे जा)</span>
              </Link>
            </Button>

            {/* Month Navigator */}
            <div className="flex items-center gap-1.5 self-start sm:self-auto bg-muted/60 p-1 rounded-lg border border-border/50">
              <Button
                variant="ghost"
                size="sm"
                onClick={handlePrevMonth}
                className="h-7 w-7 p-0 cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="size-3.5" />
              </Button>

              <span className="text-xs font-bold font-mono px-2 text-foreground min-w-[120px] text-center">
                {monthTitle}
              </span>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleNextMonth}
                className="h-7 w-7 p-0 cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Customer Bio & Action Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <User className="size-5 text-primary" />
                  <span>{customer.name}</span>
                </h2>
                {renderStatusBadge(status)}
                {isMonthClosed && (
                  <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-300 text-xs">
                    Month Closed
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="size-3.5" /> {customer.phone}
                </span>
                {customer.area && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" /> {customer.area}, {customer.city || "Pune"}
                    </span>
                  </>
                )}
                <span>•</span>
                <span className="uppercase text-[10px] font-semibold bg-muted px-1.5 py-0.5 rounded">
                  Lang: {customer.language}
                </span>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Settle / Record Payment (Prominent Green) */}
              <PaymentDialog
                customerId={customer.id}
                customerName={customer.name}
                monthKey={selectedMonth}
                pendingBalancePaise={closingBalance > 0 ? closingBalance : 0}
                isMonthClosed={isMonthClosed}
                onSuccess={() => router.refresh()}
                trigger={
                  <Button
                    size="sm"
                    disabled={isMonthClosed}
                    className="h-9 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 font-semibold shadow-xs cursor-pointer"
                  >
                    <CreditCard className="size-4" />
                    <span>Settle Payment (रक्कम जमा करा)</span>
                  </Button>
                }
              />

              {/* WhatsApp Share */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 text-xs text-emerald-700 hover:text-emerald-800 border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-300 dark:bg-emerald-950/40"
              >
                <a href={waLink} target="_blank" rel="noopener noreferrer">
                  <Share2 className="size-3.5 text-emerald-600" />
                  <span>Send WhatsApp</span>
                </a>
              </Button>

              {/* Download PDF */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPDF}
                className="h-9 gap-1.5 text-xs shadow-xs"
              >
                <Download className="size-3.5" />
                <span>PDF Statement</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 5-Metric Financial Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-card rounded-xl p-3.5 border border-border shadow-xs space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground block">Opening Balance (मागील बाकी)</span>
          <span className="text-base sm:text-lg font-bold font-mono text-foreground block">
            {formatINR(openingBalance)}
          </span>
          <span className="text-[10px] text-muted-foreground block">Brought forward</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border border-border shadow-xs space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground block">Total Billed (चालू बिल)</span>
          <span className="text-base sm:text-lg font-bold font-mono text-blue-600 dark:text-blue-400 block">
            {formatINR(totalBilled)}
          </span>
          <span className="text-[10px] text-muted-foreground block truncate">Orders in {monthTitle}</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border border-border shadow-xs space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground block">Advance Paid (जमा ॲडव्हान्स)</span>
          <span className="text-base sm:text-lg font-bold font-mono text-amber-600 dark:text-amber-400 block">
            {formatINR(advancePaid)}
          </span>
          <span className="text-[10px] text-muted-foreground block">Deposit applied</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border border-border shadow-xs space-y-1">
          <span className="text-[11px] font-medium text-muted-foreground block">Total Paid (जमा रक्कम)</span>
          <div className="flex items-center justify-between gap-2">
            <span className="text-base sm:text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {formatINR(totalPaid)}
            </span>
            <PaymentDialog
              customerId={customer.id}
              customerName={customer.name}
              monthKey={selectedMonth}
              pendingBalancePaise={closingBalance > 0 ? closingBalance : 0}
              isMonthClosed={isMonthClosed}
              onSuccess={() => router.refresh()}
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isMonthClosed}
                  className="h-6 px-2 text-[11px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 gap-1 font-semibold shadow-2xs cursor-pointer shrink-0"
                  title="Record / Settle payment"
                >
                  <Banknote className="size-3 text-emerald-600" />
                  <span>{totalPaid > 0 ? "+ Add" : "+ Settle"}</span>
                </Button>
              }
            />
          </div>
          <span className="text-[10px] text-muted-foreground block">Cash / UPI / Card</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border border-border shadow-xs space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[11px] font-medium text-muted-foreground block">
            {closingBalance < 0 ? "Advance / Credit (शिल्लक ॲडव्हान्स)" : "Net Due (एकूण येणे बाकी)"}
          </span>
          <span
            className={`text-base sm:text-lg font-bold font-mono block ${
              closingBalance < 0
                ? "text-purple-600 dark:text-purple-400"
                : closingBalance === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatINR(Math.abs(closingBalance))}
          </span>
          <span className="text-[10px] text-muted-foreground block">
            {closingBalance < 0 ? "Available credit" : closingBalance === 0 ? "Account settled" : "Due pending (येणे शिल्लक)"}
          </span>
        </div>
      </div>

      {/* Main Content Tabs: Day-by-Day Statement & Payments History */}
      <Tabs defaultValue="statement" className="w-full space-y-4">
        {/* Roomy, Beautiful Tab Selector */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <TabsList className="h-10 p-1 bg-muted/80 rounded-xl inline-flex w-auto gap-1 border border-border/50">
            <TabsTrigger
              value="statement"
              className="h-8 px-3.5 text-xs font-semibold rounded-lg gap-2 data-active:bg-background data-active:text-foreground data-active:shadow-xs transition-all cursor-pointer"
            >
              <Receipt className="size-3.5 text-blue-500" />
              <span>Day-by-Day Statement ({statement.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="payments"
              className="h-8 px-3.5 text-xs font-semibold rounded-lg gap-2 data-active:bg-background data-active:text-foreground data-active:shadow-xs transition-all cursor-pointer"
            >
              <CreditCard className="size-3.5 text-emerald-500" />
              <span>Payments List ({payments.length})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: Day-by-Day Statement */}
        <TabsContent value="statement" className="space-y-4 mt-0">
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <Table className="text-xs">
                <TableHeader className="bg-muted/60">
                  <TableRow>
                    <TableHead className="w-28 font-semibold">Date</TableHead>
                    <TableHead className="font-semibold min-w-[280px]">Particulars / Description</TableHead>
                    <TableHead className="w-32 text-right font-semibold text-blue-700 dark:text-blue-300">
                      Billed / Debit (₹)
                    </TableHead>
                    <TableHead className="w-32 text-right font-semibold text-emerald-700 dark:text-emerald-300">
                      Paid / Credit (₹)
                    </TableHead>
                    <TableHead className="w-36 text-right font-semibold pr-4">
                      Running Balance (₹)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Opening Balance Row */}
                  <TableRow className="bg-muted/20 italic">
                    <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                      01 {monthTitle.slice(0, 3)}
                    </TableCell>
                    <TableCell className="font-medium text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                        <span>Opening Balance Brought Forward (मागील महिना बाकी)</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">-</TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">-</TableCell>
                    <TableCell className="text-right font-mono font-bold pr-4">
                      {formatINR(openingBalance)}
                    </TableCell>
                  </TableRow>

                  {/* Statement Entries */}
                  {statement.length > 0 ? (
                    statement.map((item) => {
                      const isOrder = item.type === "ORDER"
                      // Format multi-product description nicely into readable chips
                      const productsList = item.description.split(",").map((s) => s.trim()).filter(Boolean)

                      return (
                        <TableRow key={item.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="font-mono whitespace-nowrap text-muted-foreground">
                            {formatDisplayDate(item.date)}
                          </TableCell>

                          <TableCell className="font-medium">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 text-foreground font-semibold">
                                {isOrder ? (
                                  <Receipt className="size-3.5 text-blue-500 shrink-0" />
                                ) : (
                                  <Banknote className="size-3.5 text-emerald-500 shrink-0" />
                                )}
                                <span>{isOrder ? "Daily Milk & Dairy Delivery" : "Payment Settlement"}</span>
                              </div>

                              {/* Formatted Product Badges */}
                              {isOrder && productsList.length > 0 ? (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {productsList.map((prod, idx) => (
                                    <span
                                      key={idx}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 text-[11px] text-blue-800 dark:text-blue-300 font-medium"
                                    >
                                      <Package className="size-2.5 text-blue-500" />
                                      {prod}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">{item.description}</span>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                            {item.debit > 0 ? formatINR(item.debit) : "-"}
                          </TableCell>

                          <TableCell className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {item.credit > 0 ? formatINR(item.credit) : "-"}
                          </TableCell>

                          <TableCell className="text-right font-mono font-bold pr-4">
                            {formatINR(item.runningBalance)}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No orders or payments recorded for this customer in {monthTitle}.
                      </TableCell>
                    </TableRow>
                  )}

                  {/* Closing Balance Summary Row */}
                  <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
                    <TableCell colSpan={2} className="font-bold">
                      CLOSING BALANCE ({monthTitle}) • एकूण शिल्लक बाकी
                    </TableCell>
                    <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                      {formatINR(totalBilled)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {formatINR(totalPaid + advancePaid)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-sm font-bold pr-4 ${
                        closingBalance < 0
                          ? "text-purple-600 dark:text-purple-400"
                          : closingBalance === 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatINR(Math.abs(closingBalance))} {closingBalance < 0 ? "(Credit)" : ""}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: Payments List */}
        <TabsContent value="payments" className="space-y-4 mt-0">
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <Table className="text-xs">
                <TableHeader className="bg-muted/60">
                  <TableRow>
                    <TableHead className="w-32 font-semibold">Date</TableHead>
                    <TableHead className="w-28 font-semibold">Mode</TableHead>
                    <TableHead className="font-semibold">Reference / UTR</TableHead>
                    <TableHead className="w-36 text-right font-semibold text-emerald-700 dark:text-emerald-300">
                      Amount (₹)
                    </TableHead>
                    <TableHead className="font-semibold">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length > 0 ? (
                    payments.map((p) => {
                      return (
                        <TableRow key={p.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                            {formatDisplayDate(p.date)}
                          </TableCell>

                          <TableCell className="font-medium">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-semibold bg-background">
                              {p.mode === "UPI" ? (
                                <QrCode className="size-3 text-blue-500" />
                              ) : p.mode === "CASH" ? (
                                <Banknote className="size-3 text-emerald-500" />
                              ) : (
                                <CreditCard className="size-3 text-purple-500" />
                              )}
                              <span>{p.mode}</span>
                            </span>
                          </TableCell>

                          <TableCell className="font-mono text-muted-foreground">
                            {p.reference || "-"}
                          </TableCell>

                          <TableCell className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            {formatINR(p.amount)}
                          </TableCell>

                          <TableCell className="text-muted-foreground">
                            {p.notes || "-"}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No payments recorded for this customer in {monthTitle}.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
