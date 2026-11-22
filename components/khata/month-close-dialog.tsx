"use client"

import { useState, useTransition } from "react"
import { Lock, Unlock, AlertTriangle, CheckCircle2, Loader2, ArrowRight } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { getNextMonthKey } from "@/lib/khata"
import { closeMonthAction, reopenMonthAction } from "@/server/actions/khata"

interface MonthCloseDialogProps {
  monthKey: string
  isMonthClosed: boolean
  totalCustomers: number
  onSuccess?: () => void
}

export function MonthCloseDialog({
  monthKey,
  isMonthClosed,
  totalCustomers,
  onSuccess,
}: MonthCloseDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const nextMonth = getNextMonthKey(monthKey)

  const [year, month] = monthKey.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthTitle = `${monthNames[parseInt(month, 10) - 1] || monthKey} ${year}`

  const handleCloseMonth = () => {
    startTransition(async () => {
      try {
        const res = await closeMonthAction(monthKey)
        if (res.ok) {
          toast.success(`Month ${monthTitle} closed successfully!`, {
            description: `All ${res.data.customersCount} customer accounts snapshotted and carried forward to ${nextMonth}.`,
          })
          setOpen(false)
          onSuccess?.()
        } else {
          toast.error("Failed to close month", { description: res.error })
        }
      } catch (err) {
        toast.error("An error occurred", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  const handleReopenMonth = () => {
    startTransition(async () => {
      try {
        const res = await reopenMonthAction(monthKey)
        if (res.ok) {
          toast.success(`Month ${monthTitle} reopened!`, {
            description: "Daily orders and payments can now be modified for this month.",
          })
          setOpen(false)
          onSuccess?.()
        } else {
          toast.error("Failed to reopen month", { description: res.error })
        }
      } catch (err) {
        toast.error("An error occurred", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  if (isMonthClosed) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40"
          >
            <Unlock className="size-3.5" />
            <span>Reopen Month</span>
          </Button>
        } />

        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="size-5" />
              <span>Reopen Month ({monthTitle})?</span>
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              This month is currently <strong className="text-foreground">CLOSED</strong>. Reopening will unlock customer daily deliveries and payments for editing.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Important consequences:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Daily order entries for this month will be editable again.</li>
              <li>New customer payments can be recorded for this month.</li>
              <li>
                If you modify orders or payments, you must close the month again to update the carried forward opening balances for <strong className="text-foreground">{nextMonth}</strong>.
              </li>
            </ul>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <DialogClose render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            } />
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isPending}
              onClick={handleReopenMonth}
              className="gap-2 bg-amber-600 hover:bg-amber-700 text-white"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Reopening...</span>
                </>
              ) : (
                <>
                  <Unlock className="size-4" />
                  <span>Yes, Reopen Month</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button size="sm" className="gap-1.5 text-xs shadow-xs font-medium">
          <Lock className="size-3.5" />
          <span>Close Month</span>
        </Button>
      } />

      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Lock className="size-5 text-primary" />
            <span>Finalize & Close Khata for {monthTitle}?</span>
          </DialogTitle>
          <DialogDescription className="text-xs pt-1">
            End-of-month snapshot for <strong className="text-foreground">{totalCustomers} active customers</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-xs space-y-2">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              <strong>Snapshots all balances</strong>: Freezes total billed, advances, payments, and closing balance for each customer.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              <strong>Carries balances forward</strong>: Closing dues/credits will become the opening balance for next month (<strong className="text-foreground flex items-center inline-flex gap-1">{monthKey} <ArrowRight className="size-3" /> {nextMonth}</strong>).
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              <strong>Locks daily orders</strong>: Prevents accidental morning delivery edits in {monthTitle}.
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <DialogClose render={
            <Button type="button" variant="outline" size="sm">
              Keep Open
            </Button>
          } />
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={handleCloseMonth}
            className="gap-2 font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Closing Month...</span>
              </>
            ) : (
              <>
                <Lock className="size-4" />
                <span>Yes, Finalize & Close Month</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
