"use client"

import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Banknote,
  QrCode,
  CreditCard,
  Truck,
  FileText,
  Save,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Loader2,
  TrendingUp,
  TrendingDown,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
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
import { rupeesToPaise, paiseToRupees, formatINR } from "@/lib/money"
import { formatDisplayDate } from "@/lib/dates"
import { saveDailyLedgerAction, deleteDailyLedgerAction } from "@/server/actions/ledger"
import type { DailyLedgerRecord } from "@/server/queries/ledger"

const formSchema = z.object({
  stockPurchasedRupees: z
    .string()
    .trim()
    .refine((v) => !v || !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0, {
      message: "Enter a valid positive rupee amount",
    }),
  cashReceivedRupees: z
    .string()
    .trim()
    .refine((v) => !v || !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0, {
      message: "Enter a valid positive rupee amount",
    }),
  upiReceivedRupees: z
    .string()
    .trim()
    .refine((v) => !v || !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0, {
      message: "Enter a valid positive rupee amount",
    }),
  cardReceivedRupees: z
    .string()
    .trim()
    .refine((v) => !v || !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0, {
      message: "Enter a valid positive rupee amount",
    }),
  otherExpensesRupees: z
    .string()
    .trim()
    .refine((v) => !v || !isNaN(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0, {
      message: "Enter a valid positive rupee amount",
    }),
  notes: z.string().trim().max(1000, "Notes cannot exceed 1000 characters").optional(),
})

type FormValues = z.infer<typeof formSchema>

interface DailyLedgerFormProps {
  date: string
  initialLedger: DailyLedgerRecord
  totalBilledFromOrders?: number // in paise
  onSaveSuccess?: () => void
}

export function DailyLedgerForm({
  date,
  initialLedger,
  totalBilledFromOrders = 0,
  onSaveSuccess,
}: DailyLedgerFormProps) {
  const [isPending, startTransition] = useTransition()
  const [isDeleting, setIsDeleting] = useState(false)
  const isExistingEntry = Boolean(initialLedger.id)

  const defaultValues: FormValues = {
    stockPurchasedRupees: initialLedger.stockPurchased > 0 ? paiseToRupees(initialLedger.stockPurchased).toString() : "",
    cashReceivedRupees: initialLedger.cashReceived > 0 ? paiseToRupees(initialLedger.cashReceived).toString() : "",
    upiReceivedRupees: initialLedger.upiReceived > 0 ? paiseToRupees(initialLedger.upiReceived).toString() : "",
    cardReceivedRupees: initialLedger.cardReceived > 0 ? paiseToRupees(initialLedger.cardReceived).toString() : "",
    otherExpensesRupees: initialLedger.otherExpenses > 0 ? paiseToRupees(initialLedger.otherExpenses).toString() : "",
    notes: initialLedger.notes || "",
  }

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  })

  // Watch form values for live auto-calculation
  const watchedStock = watch("stockPurchasedRupees")
  const watchedCash = watch("cashReceivedRupees")
  const watchedUpi = watch("upiReceivedRupees")
  const watchedCard = watch("cardReceivedRupees")
  const watchedExpenses = watch("otherExpensesRupees")

  const liveStockPaise = rupeesToPaise(watchedStock || "0")
  const liveCashPaise = rupeesToPaise(watchedCash || "0")
  const liveUpiPaise = rupeesToPaise(watchedUpi || "0")
  const liveCardPaise = rupeesToPaise(watchedCard || "0")
  const liveExpensesPaise = rupeesToPaise(watchedExpenses || "0")

  const liveTotalReceived = liveCashPaise + liveUpiPaise + liveCardPaise
  const liveTotalOutflow = liveStockPaise + liveExpensesPaise
  const liveNetCashflow = liveTotalReceived - liveTotalOutflow
  const liveBilledMinusReceived = totalBilledFromOrders - liveTotalReceived

  const onSubmit = (values: FormValues) => {
    startTransition(async () => {
      try {
        const payload = {
          date,
          stockPurchased: rupeesToPaise(values.stockPurchasedRupees || "0"),
          cashReceived: rupeesToPaise(values.cashReceivedRupees || "0"),
          upiReceived: rupeesToPaise(values.upiReceivedRupees || "0"),
          cardReceived: rupeesToPaise(values.cardReceivedRupees || "0"),
          otherExpenses: rupeesToPaise(values.otherExpensesRupees || "0"),
          notes: values.notes?.trim() || "",
        }

        const res = await saveDailyLedgerAction(payload)
        if (res.ok) {
          toast.success(`Ledger for ${formatDisplayDate(date)} saved successfully!`, {
            description: `Collections: ${formatINR(liveTotalReceived)} • Net: ${formatINR(liveNetCashflow)}`,
          })
          reset(values)
          onSaveSuccess?.()
        } else {
          toast.error("Failed to save ledger", { description: res.error })
        }
      } catch (err) {
        toast.error("An unexpected error occurred while saving", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteDailyLedgerAction(date)
      if (res.ok) {
        toast.success(`Ledger entry for ${formatDisplayDate(date)} cleared`)
        reset({
          stockPurchasedRupees: "",
          cashReceivedRupees: "",
          upiReceivedRupees: "",
          cardReceivedRupees: "",
          otherExpensesRupees: "",
          notes: "",
        })
        onSaveSuccess?.()
      } else {
        toast.error("Failed to delete entry", { description: res.error })
      }
    } catch (err) {
      toast.error("Failed to delete entry", {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <span>Day-End Closing Entry</span>
              {isExistingEntry && (
                <span className="inline-flex items-center gap-1 text-xs font-normal text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="size-3" /> Recorded
                </span>
              )}
            </CardTitle>
            <CardDescription className="text-xs">
              Record procurement costs and split incoming customer collections for {formatDisplayDate(date, { includeDayOfWeek: true })}
            </CardDescription>
          </div>
          {isDirty && (
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400 animate-pulse">
              ● Unsaved changes
            </span>
          )}
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {/* Section 1: Stock Purchase (Cost) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b pb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Truck className="size-3.5 text-rose-500" />
              <span>1. Stock Procurement & Purchases</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="stockPurchasedRupees" className="text-xs font-medium flex items-center gap-1.5">
                  <span>Stock Purchased (Milk / Goods Cost)</span>
                  <span className="text-muted-foreground font-normal">(₹)</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    ₹
                  </span>
                  <Input
                    id="stockPurchasedRupees"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 18500"
                    className="pl-7 text-base font-medium h-11"
                    {...register("stockPurchasedRupees")}
                  />
                </div>
                {errors.stockPurchasedRupees && (
                  <p className="text-xs text-destructive">{errors.stockPurchasedRupees.message}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Morning milk procurement, dairy wholesale purchases, packaging
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="otherExpensesRupees" className="text-xs font-medium flex items-center gap-1.5">
                  <span>Other Day Expenses (Optional)</span>
                  <span className="text-muted-foreground font-normal">(₹)</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    ₹
                  </span>
                  <Input
                    id="otherExpensesRupees"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 450"
                    className="pl-7 text-base font-medium h-11"
                    {...register("otherExpensesRupees")}
                  />
                </div>
                {errors.otherExpensesRupees && (
                  <p className="text-xs text-destructive">{errors.otherExpensesRupees.message}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Fuel / diesel, ice blocks, vehicle maintenance, shop supplies
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Money Received Split */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b pb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Banknote className="size-3.5 text-emerald-500" />
              <span>2. Money Received Split (Cash, UPI, Card)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Cash */}
              <div className="space-y-1.5 rounded-lg border border-border/80 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cashReceivedRupees" className="text-xs font-medium flex items-center gap-1.5">
                    <Banknote className="size-4 text-emerald-600" />
                    <span>Cash Received</span>
                  </Label>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    Till
                  </span>
                </div>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    ₹
                  </span>
                  <Input
                    id="cashReceivedRupees"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    className="pl-7 text-base font-medium h-10 bg-background"
                    {...register("cashReceivedRupees")}
                  />
                </div>
                {errors.cashReceivedRupees && (
                  <p className="text-xs text-destructive">{errors.cashReceivedRupees.message}</p>
                )}
                <span className="text-[11px] text-muted-foreground block">Physical cash collected</span>
              </div>

              {/* UPI */}
              <div className="space-y-1.5 rounded-lg border border-border/80 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label htmlFor="upiReceivedRupees" className="text-xs font-medium flex items-center gap-1.5">
                    <QrCode className="size-4 text-sky-600" />
                    <span>UPI Received</span>
                  </Label>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    Online
                  </span>
                </div>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    ₹
                  </span>
                  <Input
                    id="upiReceivedRupees"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    className="pl-7 text-base font-medium h-10 bg-background"
                    {...register("upiReceivedRupees")}
                  />
                </div>
                {errors.upiReceivedRupees && (
                  <p className="text-xs text-destructive">{errors.upiReceivedRupees.message}</p>
                )}
                <span className="text-[11px] text-muted-foreground block">PhonePe, GPay, Paytm</span>
              </div>

              {/* Card / POS */}
              <div className="space-y-1.5 rounded-lg border border-border/80 p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cardReceivedRupees" className="text-xs font-medium flex items-center gap-1.5">
                    <CreditCard className="size-4 text-purple-600" />
                    <span>Card / Debit Card</span>
                  </Label>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    POS
                  </span>
                </div>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    ₹
                  </span>
                  <Input
                    id="cardReceivedRupees"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    className="pl-7 text-base font-medium h-10 bg-background"
                    {...register("cardReceivedRupees")}
                  />
                </div>
                {errors.cardReceivedRupees && (
                  <p className="text-xs text-destructive">{errors.cardReceivedRupees.message}</p>
                )}
                <span className="text-[11px] text-muted-foreground block">Swipe machine collections</span>
              </div>
            </div>
          </div>

          {/* Section 3: Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-medium flex items-center gap-1.5">
              <FileText className="size-3.5 text-muted-foreground" />
              <span>Day Notes / Closing Remarks</span>
            </Label>
            <Textarea
              id="notes"
              rows={2}
              placeholder="e.g. 50L extra buffalo milk purchased from farm; Ramesh paid 2 months advance"
              className="resize-none text-sm"
              {...register("notes")}
            />
            {errors.notes && <p className="text-xs text-destructive">{errors.notes.message}</p>}
          </div>

          {/* Section 4: Live Auto-Calculated Summary Box */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-primary">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-4" /> Live Calculation for This Entry
              </span>
              <span>{formatDisplayDate(date)}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-background/80 rounded-lg p-2.5 border">
                <span className="text-[11px] text-muted-foreground block">Entered Collections</span>
                <span className="font-bold text-foreground text-base">
                  {formatINR(liveTotalReceived)}
                </span>
              </div>
              <div className="bg-background/80 rounded-lg p-2.5 border">
                <span className="text-[11px] text-muted-foreground block">Stock & Expenses</span>
                <span className="font-bold text-foreground text-base">
                  {formatINR(liveTotalOutflow)}
                </span>
              </div>
              <div className="bg-background/80 rounded-lg p-2.5 border">
                <span className="text-[11px] text-muted-foreground block">Billed - Received</span>
                <span className="font-bold text-foreground text-base">
                  {formatINR(liveBilledMinusReceived)}
                </span>
              </div>
              <div className="bg-background/80 rounded-lg p-2.5 border">
                <span className="text-[11px] text-muted-foreground block">Net Day Margin</span>
                <span
                  className={`font-bold text-base flex items-center gap-1 ${
                    liveNetCashflow >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {liveNetCashflow >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                  {formatINR(liveNetCashflow)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="pt-2 border-t flex flex-col sm:flex-row gap-2 sm:justify-between">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="submit"
              disabled={isPending}
              className="gap-2 shadow-xs w-full sm:w-auto min-w-36 h-10"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  <span>Save Day Entry</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || isPending}
              onClick={() => reset(defaultValues)}
              className="gap-1.5 h-10"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </Button>
          </div>

          {isExistingEntry && (
            <Dialog>
              <DialogTrigger render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending || isDeleting}
                  className="text-destructive hover:bg-destructive/10 gap-1.5 text-xs h-10"
                >
                  <Trash2 className="size-3.5" />
                  <span>Clear This Day&apos;s Entry</span>
                </Button>
              } />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Clear Daily Ledger for {formatDisplayDate(date)}?</DialogTitle>
                  <DialogDescription>
                    This will remove the recorded stock purchase costs and collections for this date.
                    Customer order records and monthly billing will not be affected.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
                  <DialogClose render={
                    <Button variant="outline" size="sm">
                      Cancel
                    </Button>
                  } />
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? "Clearing..." : "Yes, Clear Entry"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </CardFooter>
      </form>
    </Card>
  )
}
