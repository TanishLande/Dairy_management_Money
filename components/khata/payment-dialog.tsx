"use client"

import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  CreditCard,
  Banknote,
  QrCode,
  Building,
  Sparkles,
  Loader2,
  Calendar,
  FileText,
  Hash,
  CheckCircle2,
  ArrowRight,
  TrendingDown,
} from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { rupeesToPaise, formatINR } from "@/lib/money"
import { todayIST } from "@/lib/dates"
import { recordPaymentAction } from "@/server/actions/khata"

const paymentFormSchema = z.object({
  customerId: z.string().uuid("Please select a customer"),
  khataMonth: z.string().regex(/^\d{4}-\d{2}$/, "Month must be YYYY-MM"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  amountRupees: z
    .string()
    .trim()
    .min(1, "Enter payment amount")
    .refine((v) => !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) > 0, {
      message: "Enter a valid positive payment amount",
    }),
  mode: z.enum(["CASH", "UPI", "CARD", "BANK", "ADVANCE"]),
  reference: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
})

type PaymentFormValues = z.infer<typeof paymentFormSchema>

interface PaymentDialogProps {
  customerId: string
  customerName: string
  monthKey: string
  pendingBalancePaise?: number
  isMonthClosed?: boolean
  trigger?: React.ReactNode
  onSuccess?: () => void
  onPaymentRecorded?: (amountPaise: number) => void
}

export function PaymentDialog({
  customerId,
  customerName,
  monthKey,
  pendingBalancePaise = 0,
  isMonthClosed = false,
  trigger,
  onSuccess,
  onPaymentRecorded,
}: PaymentDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      customerId,
      khataMonth: monthKey,
      date: todayIST(),
      amountRupees: "",
      mode: "UPI",
      reference: "",
      notes: "",
    },
  })

  const watchedAmount = watch("amountRupees")
  const watchedMode = watch("mode")
  const enteredPaise = rupeesToPaise(watchedAmount || "0")

  // Fill full pending balance shortcut (पूर्ण जमा)
  const handlePayFullPending = () => {
    if (pendingBalancePaise > 0) {
      setValue("amountRupees", (pendingBalancePaise / 100).toString(), {
        shouldValidate: true,
      })
    }
  }

  const onSubmit = (values: PaymentFormValues) => {
    startTransition(async () => {
      try {
        const paise = rupeesToPaise(values.amountRupees)
        const res = await recordPaymentAction({
          customerId: values.customerId,
          khataMonth: values.khataMonth,
          date: values.date,
          amount: paise,
          mode: values.mode,
          reference: values.reference || undefined,
          notes: values.notes || undefined,
        })

        if (res.ok) {
          toast.success(`Payment of ${formatINR(paise)} recorded for ${customerName}`, {
            description: `Mode: ${values.mode} • Date: ${values.date}`,
          })
          onPaymentRecorded?.(paise)
          reset()
          setOpen(false)
          onSuccess?.()
        } else {
          toast.error("Failed to record payment", { description: res.error })
        }
      } catch (err) {
        toast.error("An error occurred while saving payment", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger ? (
        trigger as React.ReactElement
      ) : (
        <Button size="sm" className="gap-1.5 font-medium shadow-xs">
          <Banknote className="size-4" />
          <span>Record Payment</span>
        </Button>
      )} />

      <DialogContent className="sm:max-w-[460px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="size-5 text-emerald-600" />
            <span>Record Payment / Advance</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Customer: <strong className="text-foreground">{customerName}</strong> • Month: {monthKey}
          </DialogDescription>
        </DialogHeader>

        {isMonthClosed && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-2.5 text-xs text-amber-800 dark:text-amber-200">
            ⚠️ This month&apos;s khata is CLOSED. Reopen the month or record payment against an open month.
          </div>
        )}

        {pendingBalancePaise > 0 && (
          <div className="rounded-xl bg-muted/60 p-3 border border-border text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">
                Current Pending Due (चालू येणे बाकी)
              </span>
              <span className="font-bold text-foreground text-base font-mono text-rose-600 dark:text-rose-400">
                {formatINR(pendingBalancePaise)}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePayFullPending}
              className="text-xs h-8 gap-1 font-semibold text-emerald-700 border-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 cursor-pointer shrink-0"
            >
              <Sparkles className="size-3 text-emerald-600" />
              <span>Pay Full (पूर्ण: {formatINR(pendingBalancePaise)})</span>
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          {/* Amount in Rupees entered by user */}
          <div className="space-y-1.5">
            <Label htmlFor="amountRupees" className="text-xs font-semibold">
              Enter Amount Paid (जमा केलेली रक्कम ₹) <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                ₹
              </span>
              <Input
                id="amountRupees"
                type="number"
                step="0.01"
                min="1"
                placeholder="0.00"
                className="pl-7 text-lg font-bold h-11"
                autoFocus
                {...register("amountRupees")}
              />
            </div>
            {errors.amountRupees && (
              <p className="text-xs text-destructive">{errors.amountRupees.message}</p>
            )}

            {/* Live Reduction from Pending Amount */}
            {enteredPaise > 0 && pendingBalancePaise > 0 && (
              <div className="mt-2 p-2.5 rounded-lg border bg-background/95 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between text-[11px] font-sans font-semibold text-foreground border-b pb-1.5">
                  <span>बाकी कपात हिशोब (Pending Reduction)</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Auto-reduced</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-1 rounded bg-muted/40">
                    <span className="text-[10px] font-sans text-muted-foreground block">चालू बाकी</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      {formatINR(pendingBalancePaise)}
                    </span>
                  </div>

                  <div className="p-1 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                    <span className="text-[10px] font-sans text-emerald-700 dark:text-emerald-300 block">आता जमा</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      - {formatINR(enteredPaise)}
                    </span>
                  </div>

                  <div className="p-1 rounded bg-muted/40">
                    <span className="text-[10px] font-sans text-muted-foreground block">नवीन येणे बाकी</span>
                    <span className="font-bold">
                      {enteredPaise >= pendingBalancePaise ? (
                        <span className="text-emerald-600 dark:text-emerald-400">₹0.00</span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">
                          {formatINR(pendingBalancePaise - enteredPaise)}
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Explanation Banner */}
                <div className="font-sans text-[11px] pt-0.5">
                  {enteredPaise < pendingBalancePaise ? (
                    <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-1.5 rounded border border-amber-200 dark:border-amber-900">
                      <TrendingDown className="size-3.5 shrink-0 text-amber-600" />
                      <span>
                        {formatINR(enteredPaise)} वजा होऊन नवीन येणे बाकी <strong>{formatINR(pendingBalancePaise - enteredPaise)}</strong> राहील.
                      </span>
                    </div>
                  ) : enteredPaise === pendingBalancePaise ? (
                    <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-1.5 rounded border border-emerald-200 dark:border-emerald-900">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                      <span>
                        खाते पूर्ण निरंक (₹0.00) होईल.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-purple-800 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 p-1.5 rounded border border-purple-200 dark:border-purple-900">
                      <Sparkles className="size-3.5 shrink-0 text-purple-600" />
                      <span>
                        बाकीपेक्षा <strong>{formatINR(enteredPaise - pendingBalancePaise)}</strong> जास्त रक्कम ॲडव्हान्स म्हणून जमा राहील.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mode & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5 min-w-0">
              <Label className="text-xs font-semibold">Payment Mode</Label>
              <Select
                value={watchedMode}
                onValueChange={(val) => {
                  if (val) setValue("mode", val as PaymentFormValues["mode"])
                }}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">
                    <div className="flex items-center gap-1.5">
                      <QrCode className="size-3.5 text-blue-500" />
                      <span>UPI (GPay/PhonePe)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="CASH">
                    <div className="flex items-center gap-1.5">
                      <Banknote className="size-3.5 text-emerald-500" />
                      <span>Cash</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="CARD">
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="size-3.5 text-purple-500" />
                      <span>Card / POS</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="BANK">
                    <div className="flex items-center gap-1.5">
                      <Building className="size-3.5 text-indigo-500" />
                      <span>Bank Transfer</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="ADVANCE">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="size-3.5 text-amber-500" />
                      <span>Advance Deposit</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <Label htmlFor="date" className="text-xs font-semibold flex items-center gap-1">
                <Calendar className="size-3 text-muted-foreground" />
                <span>Payment Date</span>
              </Label>
              <Input
                id="date"
                type="date"
                className="h-9 w-full text-xs"
                {...register("date")}
              />
              {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
            </div>
          </div>

          {/* Reference */}
          <div className="space-y-1.5">
            <Label htmlFor="reference" className="text-xs font-medium flex items-center gap-1">
              <Hash className="size-3 text-muted-foreground" />
              <span>Reference / UTR / Cheque (Optional)</span>
            </Label>
            <Input
              id="reference"
              placeholder="e.g. UPI Ref / Google Pay Txn ID"
              className="text-xs h-9"
              {...register("reference")}
            />
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-medium flex items-center gap-1">
              <FileText className="size-3 text-muted-foreground" />
              <span>Notes (Optional)</span>
            </Label>
            <Textarea
              id="notes"
              rows={2}
              placeholder="e.g. Paid in cash at counter"
              className="text-xs resize-none"
              {...register("notes")}
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <DialogClose render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            } />
            <Button
              type="submit"
              disabled={isPending || isMonthClosed}
              className="gap-2 font-medium"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Save Payment (रक्कम जमा करा)</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
