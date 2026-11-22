"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Download,
  Share2,
  Receipt,
  FileText,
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
            <CheckCircle2 className="size-3.5" /> Paid in Full
          </Badge>
        )
      case "PARTIALLY_PAID":
        return (
          <Badge variant="outline" className="text-amber-700 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-xs gap-1 py-0.5">
            <Clock className="size-3.5" /> Partially Paid
          </Badge>
        )
      case "UNPAID":
        return (
          <Badge variant="destructive" className="text-xs gap-1 py-0.5">
            <AlertCircle className="size-3.5" /> Unpaid
          </Badge>
        )
      case "CREDIT":
        return (
          <Badge variant="outline" className="text-purple-700 bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-xs gap-1 py-0.5">
            <Sparkles className="size-3.5" /> Advance / Credit
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Back Link & Navigation Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="gap-1.5 text-xs">
            <Link href={`/monthly-khata?month=${selectedMonth}`}>
              <ArrowLeft className="size-4" />
              <span>Back to Monthly Khata</span>
            </Link>
          </Button>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevMonth}
            className="h-8 w-8 p-0"
            title="Previous Month"
          >
            <ChevronLeft className="size-3.5" />
          </Button>

          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              if (e.target.value) navigateToMonth(e.target.value)
            }}
            className="h-8 w-36 text-xs font-semibold bg-background"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={handleNextMonth}
            className="h-8 w-8 p-0"
            title="Next Month"
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Customer Header Card */}
      <Card className="border-border shadow-xs overflow-hidden">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Customer Details */}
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
                <span className="flex items-center gap-1">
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

            {/* Quick Actions */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              {/* WhatsApp Share */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs text-emerald-700 hover:text-emerald-800 border-emerald-300 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                <a href={waLink} target="_blank" rel="noopener noreferrer">
                  <Share2 className="size-3.5" />
                  <span>Share WhatsApp</span>
                </a>
              </Button>

              {/* Download PDF */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPDF}
                className="gap-1.5 text-xs shadow-xs"
              >
                <Download className="size-3.5" />
                <span>Download PDF</span>
              </Button>

              {/* Record Payment */}
              <PaymentDialog
                customerId={customer.id}
                customerName={customer.name}
                monthKey={selectedMonth}
                pendingBalancePaise={closingBalance > 0 ? closingBalance : 0}
                isMonthClosed={isMonthClosed}
                onSuccess={() => router.refresh()}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Closing Summary 5-Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-card rounded-xl p-3.5 border shadow-xs">
          <span className="text-[11px] text-muted-foreground block">Opening Balance</span>
          <span className="text-base font-bold text-foreground">
            {formatINR(openingBalance)}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Brought forward</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border shadow-xs">
          <span className="text-[11px] text-muted-foreground block">Total Billed</span>
          <span className="text-base font-bold text-blue-600 dark:text-blue-400">
            {formatINR(totalBilled)}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Orders in {monthTitle}</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border shadow-xs">
          <span className="text-[11px] text-muted-foreground block">Advance Paid</span>
          <span className="text-base font-bold text-amber-600 dark:text-amber-400">
            {formatINR(advancePaid)}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Deposit applied</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border shadow-xs">
          <span className="text-[11px] text-muted-foreground block">Payments Received</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(totalPaid)}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">Cash / UPI / Card</span>
        </div>

        <div className="bg-card rounded-xl p-3.5 border shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] text-muted-foreground block">
            {closingBalance < 0 ? "Advance / Credit" : "Closing Balance"}
          </span>
          <span
            className={`text-base font-bold ${
              closingBalance < 0
                ? "text-purple-600 dark:text-purple-400"
                : closingBalance === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatINR(Math.abs(closingBalance))}
          </span>
          <span className="text-[10px] text-muted-foreground block mt-0.5">
            {closingBalance < 0 ? "Available credit" : closingBalance === 0 ? "Account settled" : "Due pending"}
          </span>
        </div>
      </div>

      {/* Main Tabs: Day-by-Day Statement & Payments History */}
      <Tabs defaultValue="statement" className="w-full space-y-4">
        <TabsList className="grid grid-cols-2 w-full sm:w-80">
          <TabsTrigger value="statement" className="gap-1.5 text-xs">
            <FileText className="size-3.5" />
            <span>Day-by-Day Statement ({statement.length})</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5 text-xs">
            <CreditCard className="size-3.5" />
            <span>Payments List ({payments.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Statement */}
        <TabsContent value="statement" className="space-y-4 mt-0">
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <Table className="text-xs">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px] font-semibold">Date</TableHead>
                    <TableHead className="font-semibold">Particulars / Description</TableHead>
                    <TableHead className="text-right font-semibold text-blue-600 dark:text-blue-400">
                      Billed / Debit (₹)
                    </TableHead>
                    <TableHead className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      Paid / Credit (₹)
                    </TableHead>
                    <TableHead className="text-right font-semibold">Running Balance (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Opening Balance Row */}
                  <TableRow className="bg-muted/30 italic">
                    <TableCell className="font-mono text-muted-foreground">01 {monthTitle.slice(0, 3)}</TableCell>
                    <TableCell className="font-medium text-muted-foreground">
                      Opening Balance Brought Forward
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">-</TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">-</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatINR(openingBalance)}
                    </TableCell>
                  </TableRow>

                  {statement.length > 0 ? (
                    statement.map((item) => {
                      const isOrder = item.type === "ORDER"
                      return (
                        <TableRow key={item.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="font-mono whitespace-nowrap">
                            {formatDisplayDate(item.date)}
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-1.5">
                              {isOrder ? (
                                <Receipt className="size-3.5 text-blue-500 shrink-0" />
                              ) : (
                                <CreditCard className="size-3.5 text-emerald-500 shrink-0" />
                              )}
                              <span>{item.description}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                            {item.debit > 0 ? formatINR(item.debit) : "-"}
                          </TableCell>
                          <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                            {item.credit > 0 ? formatINR(item.credit) : "-"}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold">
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

                  {/* Closing Balance Row */}
                  <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
                    <TableCell colSpan={2}>
                      CLOSING BALANCE ({monthTitle})
                    </TableCell>
                    <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                      {formatINR(totalBilled)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {formatINR(totalPaid + advancePaid)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-sm ${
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
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px] font-semibold">Date</TableHead>
                    <TableHead className="font-semibold">Mode</TableHead>
                    <TableHead className="font-semibold">Reference / UTR</TableHead>
                    <TableHead className="text-right font-semibold">Amount (₹)</TableHead>
                    <TableHead className="font-semibold">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length > 0 ? (
                    payments.map((p) => {
                      return (
                        <TableRow key={p.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="font-mono">
                            {formatDisplayDate(p.date)}
                          </TableCell>
                          <TableCell className="font-medium">
                            <span className="inline-flex items-center gap-1">
                              {p.mode === "UPI" ? (
                                <QrCode className="size-3 text-blue-500" />
                              ) : p.mode === "CASH" ? (
                                <Banknote className="size-3 text-emerald-500" />
                              ) : (
                                <CreditCard className="size-3 text-purple-500" />
                              )}
                              {p.mode}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-muted-foreground">
                            {p.reference || "-"}
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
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
