"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Clock,
  CreditCard,
  FileText,
  User,
  Phone,
  Banknote,
  QrCode,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/money"
import { formatDisplayDate } from "@/lib/dates"
import { PaymentDialog } from "@/components/khata/payment-dialog"
import type { CustomerDueRow } from "@/lib/dues"

interface CustomerPendingTimelineDialogProps {
  customer: CustomerDueRow
  monthKey: string
  trigger?: React.ReactNode
  onPaymentSuccess?: () => void
}

export function CustomerPendingTimelineDialog({
  customer,
  monthKey,
  trigger,
  onPaymentSuccess,
}: CustomerPendingTimelineDialogProps) {
  const [open, setOpen] = useState(false)

  const totalDemand = customer.openingBalance + customer.totalBilled
  const totalPaid = customer.totalPaid + customer.advancePaid
  const paidPct = totalDemand > 0
    ? Math.min(Math.round((totalPaid / totalDemand) * 100), 100)
    : 0
  const pendingPct = Math.max(100 - paidPct, 0)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger ? (
        trigger as React.ReactElement
      ) : (
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1 hover:text-primary">
          <Clock className="size-3" />
          <span>Timeline</span>
        </Button>
      )} />

      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-base">
              <User className="size-4 text-primary" />
              <span>{customer.name}</span>
            </DialogTitle>
            <Badge
              variant={
                customer.riskLevel === "CRITICAL" || customer.riskLevel === "HIGH"
                  ? "destructive"
                  : "outline"
              }
              className="text-[10px]"
            >
              {customer.daysOverdue} Days Overdue ({customer.ageingBucket})
            </Badge>
          </div>
          <DialogDescription className="text-xs flex items-center gap-2 pt-0.5">
            <Phone className="size-3" /> {customer.phone} {customer.area ? `• ${customer.area}` : ""}
          </DialogDescription>
        </DialogHeader>

        {/* 3-Stage Visual Pipeline: Billed -> Partial Payments -> Remaining */}
        <div className="space-y-4 pt-1">
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-3">
            <span className="text-xs font-semibold text-foreground block">
              Debt Reconciliation Flow
            </span>

            <div className="grid grid-cols-3 gap-2 text-center">
              {/* Step 1: Billed */}
              <div className="bg-background rounded-lg p-2.5 border shadow-2xs">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                  1. Total Billed
                </span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400 mt-0.5 block">
                  {formatINR(totalDemand)}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Orders + Opening
                </span>
              </div>

              {/* Step 2: Partial Payments */}
              <div className="bg-background rounded-lg p-2.5 border shadow-2xs">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">
                  2. Payments
                </span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {formatINR(totalPaid)}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {paidPct}% Collected
                </span>
              </div>

              {/* Step 3: Remaining Due */}
              <div className="bg-background rounded-lg p-2.5 border shadow-2xs border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20">
                <span className="text-[10px] text-rose-600 dark:text-rose-400 block uppercase font-medium">
                  3. Pending Due
                </span>
                <span className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5 block">
                  {formatINR(customer.pendingBalance)}
                </span>
                <span className="text-[10px] text-rose-600/80 font-medium">
                  {pendingPct}% Remaining
                </span>
              </div>
            </div>

            {/* Split Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
                <span className="text-emerald-600 dark:text-emerald-400">Paid: {paidPct}%</span>
                <span className="text-rose-600 dark:text-rose-400">Remaining Due: {pendingPct}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5 flex overflow-hidden border">
                <div
                  className="bg-emerald-500 h-2.5 transition-all duration-300"
                  style={{ width: `${paidPct}%` }}
                />
                <div
                  className="bg-rose-500 h-2.5 transition-all duration-300"
                  style={{ width: `${pendingPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Breakdown Summary */}
          <div className="rounded-lg border bg-card p-3 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Opening Balance Brought Forward:</span>
              <span className="font-mono font-medium">{formatINR(customer.openingBalance)}</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Current Month Billed Orders:</span>
              <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
                {formatINR(customer.totalBilled)}
              </span>
            </div>
            {customer.advancePaid > 0 && (
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Advance Deposit Deducted:</span>
                <span className="font-mono font-medium text-amber-600 dark:text-amber-400">
                  -{formatINR(customer.advancePaid)}
                </span>
              </div>
            )}
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Payments Received:</span>
              <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
                -{formatINR(customer.totalPaid)}
              </span>
            </div>
            <div className="flex justify-between py-1 font-bold">
              <span className="text-foreground">Current Net Overdue Balance:</span>
              <span className="font-mono text-rose-600 dark:text-rose-400">
                {formatINR(customer.pendingBalance)}
              </span>
            </div>
          </div>

          {/* Recent Payments Received */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CreditCard className="size-3.5 text-primary" />
              <span>Recent Payments Received</span>
            </span>

            {customer.recentPayments.length > 0 ? (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {customer.recentPayments.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {p.mode === "UPI" ? (
                        <QrCode className="size-3.5 text-blue-500" />
                      ) : (
                        <Banknote className="size-3.5 text-emerald-500" />
                      )}
                      <span className="font-medium text-foreground">{p.mode}</span>
                      <span className="text-muted-foreground">({formatDisplayDate(p.date)})</span>
                    </div>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatINR(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 text-center rounded-lg border border-dashed text-xs text-muted-foreground">
                No recorded payments on file for this customer.
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-2 gap-2 sm:gap-0 flex-col sm:flex-row">
          <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
            <Link href={`/monthly-khata/${customer.customerId}?month=${monthKey}`}>
              <FileText className="size-3.5" />
              <span>Full Khata Statement</span>
            </Link>
          </Button>

          <PaymentDialog
            customerId={customer.customerId}
            customerName={customer.name}
            monthKey={monthKey}
            pendingBalancePaise={customer.pendingBalance}
            onSuccess={() => {
              setOpen(false)
              onPaymentSuccess?.()
            }}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
