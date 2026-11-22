"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Search,
  UserPlus,
  Save,
  Copy,
  Printer,
  CheckCircle2,
  Loader2,
  Lock,
  Package,
  Plus,
  Minus,
  WifiOff,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatINR } from "@/lib/money"
import { formatDisplayDate, todayIST, monthKeyIST } from "@/lib/dates"
import { parseISO, subDays, addDays, format } from "date-fns"
import {
  saveDayOrdersAction,
  copyYesterdayOrdersAction,
} from "@/server/actions/orders"
import { QuickCustomerDialog } from "./quick-customer-dialog"
import { DailySummaryDialog } from "./daily-summary-dialog"
import { PrintableDeliverySheet } from "./printable-delivery-sheet"
import type {
  DailyOrdersPayload,
  DailyOrderCustomer,
} from "@/server/queries/orders"

interface DailyOrdersManagerProps {
  initialData: DailyOrdersPayload
}

export function DailyOrdersManager({ initialData }: DailyOrdersManagerProps) {
  const router = useRouter()

  const { date, products, isMonthClosed } = initialData

  // State
  const [prevInitialData, setPrevInitialData] = React.useState(initialData)
  const [customerList, setCustomerList] = React.useState<DailyOrderCustomer[]>(
    initialData.customers
  )
  const [quantities, setQuantities] = React.useState<Record<string, number>>(
    initialData.existingQuantities
  )
  const [searchQuery, setSearchQuery] = React.useState("")
  const [isDirty, setIsDirty] = React.useState(false)
  const [saveStatus, setSaveStatus] = React.useState<"saved" | "saving" | "unsaved">("saved")
  const [isPending, startTransition] = React.useTransition()

  // Subscribe to browser online/offline status
  const isOnline = React.useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback)
      window.addEventListener("offline", callback)
      return () => {
        window.removeEventListener("online", callback)
        window.removeEventListener("offline", callback)
      }
    },
    () => (typeof navigator !== "undefined" ? navigator.onLine : true),
    () => true
  )
  const isOffline = !isOnline

  React.useEffect(() => {
    if (isOffline) {
      toast.error("Internet connection lost. You are now offline.", {
        description: "Order changes cannot be saved until connectivity is restored.",
      })
    }
  }, [isOffline])

  // Dialogs
  const [quickCustomerOpen, setQuickCustomerOpen] = React.useState(false)
  const [summaryOpen, setSummaryOpen] = React.useState(false)

  // Synchronize when initialData changes across date navigation
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData)
    setCustomerList(initialData.customers)
    setQuantities(initialData.existingQuantities)
    setIsDirty(false)
    setSaveStatus("saved")
  }

  // Unsaved changes prompt on tab close / reload
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isDirty])

  // Get effective rate for a customer and product
  const getEffectiveRate = React.useCallback(
    (customer: DailyOrderCustomer, productId: string) => {
      if (customer.specialRates && customer.specialRates[productId] !== undefined) {
        return customer.specialRates[productId]
      }
      const prod = products.find((p) => p.id === productId)
      return prod?.defaultRate ?? 0
    },
    [products]
  )

  // Quantity updater
  const handleQuantityChange = React.useCallback(
    (customerId: string, productId: string, val: number) => {
      if (isMonthClosed) return

      const safeVal = Math.max(0, Math.min(500, Math.round(val * 1000) / 1000))
      const key = `${customerId}:${productId}`

      setQuantities((prev) => {
        if (safeVal === 0 && prev[key] === undefined) {
          return prev
        }
        return {
          ...prev,
          [key]: safeVal,
        }
      })
      setIsDirty(true)
      setSaveStatus("unsaved")
    },
    [isMonthClosed]
  )

  // Save Day Execution
  const executeSave = React.useCallback(
    async (showToast = true) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSaveStatus("unsaved")
        toast.error("Offline: Cannot save daily orders", {
          description: "Your device is offline. Please reconnect to the internet to save orders.",
        })
        return
      }

      if (isMonthClosed) {
        toast.error("Cannot save: Month is closed.")
        return
      }

      setSaveStatus("saving")
      startTransition(async () => {
        // Build payload
        const entries = customerList.map((customer) => {
          const items = products.map((prod) => {
            const key = `${customer.id}:${prod.id}`
            const qty = quantities[key] ?? 0
            return {
              productId: prod.id,
              quantity: qty,
            }
          })
          return {
            customerId: customer.id,
            items,
          }
        })

        const res = await saveDayOrdersAction({
          date,
          entries,
        })

        if (res.ok) {
          setIsDirty(false)
          setSaveStatus("saved")
          if (showToast) {
            toast.success(
              `Orders saved successfully for ${formatDisplayDate(date)} (${res.data.savedCustomersCount} customers)`
            )
          }
        } else {
          setSaveStatus("unsaved")
          toast.error(res.error)
        }
      })
    },
    [customerList, date, isMonthClosed, products, quantities]
  )

  // Debounced Autosave (triggers 2.5s after user stops typing)
  React.useEffect(() => {
    if (!isDirty || isMonthClosed || saveStatus === "saving") {
      return
    }

    const timer = setTimeout(() => {
      executeSave(false)
    }, 2500)

    return () => clearTimeout(timer)
  }, [isDirty, isMonthClosed, saveStatus, executeSave, quantities])

  // Date navigation
  function navigateDate(targetDateString: string) {
    if (isDirty) {
      const confirmLeave = window.confirm(
        "You have unsaved orders for this date. Do you want to save before changing dates?"
      )
      if (confirmLeave) {
        executeSave(true)
      }
    }
    router.push(`/daily-orders?date=${targetDateString}`)
  }

  function handlePrevDay() {
    const current = parseISO(date)
    navigateDate(format(subDays(current, 1), "yyyy-MM-dd"))
  }

  function handleNextDay() {
    const current = parseISO(date)
    navigateDate(format(addDays(current, 1), "yyyy-MM-dd"))
  }

  function handleToday() {
    navigateDate(todayIST())
  }

  // Copy yesterday's orders
  function handleCopyYesterday() {
    if (isMonthClosed) {
      toast.error("Cannot edit: Month is closed.")
      return
    }

    startTransition(async () => {
      const res = await copyYesterdayOrdersAction(date)
      if (res.ok) {
        const copied = res.data
        const keysCount = Object.keys(copied).length
        if (keysCount === 0) {
          toast.info("No orders found on the preceding day to copy.")
          return
        }

        setQuantities((prev) => ({
          ...prev,
          ...copied,
        }))
        setIsDirty(true)
        setSaveStatus("unsaved")
        toast.success(`Copied yesterday's quantities for ${keysCount} entries! Review and save.`)
      } else {
        toast.error(res.error)
      }
    })
  }

  // Print run-sheet
  function handlePrint() {
    window.print()
  }

  // Filter customers by search
  const filteredCustomers = React.useMemo(() => {
    if (!searchQuery.trim()) return customerList
    const q = searchQuery.toLowerCase().trim()
    return customerList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.area && c.area.toLowerCase().includes(q))
    )
  }, [customerList, searchQuery])

  // Live Auto-Calculations
  const calculations = React.useMemo(() => {
    let grandTotalPaise = 0
    let activeCustomersCount = 0

    // Row totals per customer
    const customerTotals: Record<string, { totalPaise: number; itemsCount: number }> = {}

    // Column totals per product
    const productTotals: Record<string, { totalQuantity: number; totalPaise: number }> = {}
    for (const p of products) {
      productTotals[p.id] = { totalQuantity: 0, totalPaise: 0 }
    }

    for (const c of customerList) {
      let cTotal = 0
      let cItems = 0

      for (const p of products) {
        const key = `${c.id}:${p.id}`
        const qty = quantities[key] ?? 0
        if (qty > 0) {
          const rate = getEffectiveRate(c, p.id)
          const lineAmount = Math.round(qty * rate)
          cTotal += lineAmount
          cItems++

          productTotals[p.id].totalQuantity += qty
          productTotals[p.id].totalPaise += lineAmount
        }
      }

      customerTotals[c.id] = { totalPaise: cTotal, itemsCount: cItems }
      if (cItems > 0) {
        activeCustomersCount++
        grandTotalPaise += cTotal
      }
    }

    // Delivery rows for print view
    const deliveryRows = customerList.map((c) => {
      const items = products
        .map((p) => {
          const qty = quantities[`${c.id}:${p.id}`] ?? 0
          return { product: p, quantity: qty }
        })
        .filter((i) => i.quantity > 0)

      return {
        customer: c,
        items,
        totalAmount: customerTotals[c.id]?.totalPaise ?? 0,
      }
    })

    const productSummaries = products.map((p) => ({
      product: p,
      totalQuantity: Math.round(productTotals[p.id].totalQuantity * 1000) / 1000,
      totalAmount: productTotals[p.id].totalPaise,
    }))

    return {
      grandTotalPaise,
      activeCustomersCount,
      customerTotals,
      productTotals,
      deliveryRows,
      productSummaries,
    }
  }, [customerList, getEffectiveRate, products, quantities])

  const displayDate = formatDisplayDate(date, { includeDayOfWeek: true })
  const isToday = date === todayIST()

  return (
    <div className="space-y-5 pb-24">
      {/* Printable Sheet (Only visible during print) */}
      <PrintableDeliverySheet
        date={date}
        rows={calculations.deliveryRows}
        products={products}
        grandTotal={calculations.grandTotalPaise}
      />

      {/* Screen View (Hidden when printing) */}
      <div className="print:hidden space-y-5">
        {/* Offline Warning Banner */}
        {isOffline && (
          <Alert variant="destructive" className="border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200">
            <WifiOff className="size-4 text-rose-600 dark:text-rose-400" />
            <AlertTitle className="font-bold text-xs">Device is Offline</AlertTitle>
            <AlertDescription className="text-xs">
              Network connection lost. Daily orders cannot be saved or synced until your device reconnects to the internet.
            </AlertDescription>
          </Alert>
        )}

        {/* Month Lock Banner if Month is Closed */}
        {isMonthClosed && (
          <Alert variant="destructive" className="border-rose-400 bg-rose-50 dark:bg-rose-950/40">
            <Lock className="size-4" />
            <AlertTitle className="font-bold">Month {monthKeyIST(date)} is Closed</AlertTitle>
            <AlertDescription className="text-xs">
              Daily order editing is locked because this month&apos;s khata ledger has been closed.
              To make changes or enter missing orders, please reopen the month from the <b>Monthly Khata</b> section.
            </AlertDescription>
          </Alert>
        )}

        {/* Top Control Bar: Date Navigation & Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between bg-card p-4 rounded-xl border border-border/80 shadow-xs">
          {/* Date Picker & Prev/Next Steppers */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handlePrevDay}
              title="Previous Day"
              className="size-9"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/80 bg-background">
              <CalendarIcon className="size-4 text-primary shrink-0" />
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  if (e.target.value) navigateDate(e.target.value)
                }}
                className="bg-transparent text-sm font-semibold text-foreground outline-none cursor-pointer"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={handleNextDay}
              title="Next Day"
              className="size-9"
            >
              <ChevronRight className="size-4" />
            </Button>

            {!isToday && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToday}
                className="text-xs h-9 font-semibold text-primary"
              >
                Today
              </Button>
            )}

            <Badge variant="outline" className="hidden sm:inline-flex text-xs font-semibold py-1">
              {displayDate}
            </Badge>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyYesterday}
              disabled={isMonthClosed || isPending}
              className="gap-1.5 h-9 text-xs font-medium"
              title="Copy product quantities entered on previous day"
            >
              <Copy className="size-3.5" />
              <span>Copy Yesterday</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSummaryOpen(true)}
              className="gap-1.5 h-9 text-xs font-medium"
            >
              <Package className="size-3.5" />
              <span>Summary</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 h-9 text-xs font-medium"
              title="Print Morning Delivery Sheet"
            >
              <Printer className="size-3.5" />
              <span>Print Run-Sheet</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setQuickCustomerOpen(true)}
              className="gap-1.5 h-9 text-xs font-semibold shadow-xs"
            >
              <UserPlus className="size-3.5" />
              <span>Quick Add</span>
            </Button>
          </div>
        </div>

        {/* Search Bar & Stats Pill */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search customer name, phone, area..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground">
            <span>
              Serving <b>{calculations.activeCustomersCount}</b> / {customerList.length} customers
            </span>
            <span>•</span>
            <span>
              Total Value: <b className="text-foreground text-sm font-bold">{formatINR(calculations.grandTotalPaise)}</b>
            </span>
          </div>
        </div>

        {/* 1. Desktop High-Speed Excel-Like Matrix Grid (Visible on md and up) */}
        <div className="hidden md:block rounded-xl border border-border/80 bg-card overflow-x-auto shadow-xs">
          <Table className="min-w-full">
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              <TableRow>
                <TableHead className="w-56 font-bold text-xs uppercase min-w-[200px]">
                  Customer Name
                </TableHead>
                {products.map((prod) => (
                  <TableHead
                    key={prod.id}
                    className="text-center font-bold text-xs uppercase min-w-[110px]"
                  >
                    <div className="flex flex-col items-center">
                      <span className="truncate max-w-[120px]">{prod.name.split(" ")[0]}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        ({prod.unit}) • {formatINR(prod.defaultRate, { showPaise: false })}
                      </span>
                    </div>
                  </TableHead>
                ))}
                <TableHead className="text-right font-bold text-xs uppercase w-32 min-w-[110px]">
                  Bill (₹)
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={products.length + 2}
                    className="text-center py-12 text-sm text-muted-foreground"
                  >
                    No customers found matching &quot;{searchQuery}&quot;.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((cust) => {
                  const rowTotal = calculations.customerTotals[cust.id]?.totalPaise ?? 0
                  const hasOrder = rowTotal > 0

                  return (
                    <TableRow
                      key={cust.id}
                      className={`hover:bg-muted/30 transition-colors ${
                        hasOrder ? "bg-blue-50/20 dark:bg-blue-950/10" : ""
                      }`}
                    >
                      {/* Customer Info Column */}
                      <TableCell className="py-2.5 font-medium">
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm text-foreground">
                            {cust.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {cust.phone} {cust.area ? `• ${cust.area}` : ""}
                          </span>
                        </div>
                      </TableCell>

                      {/* Product Inputs */}
                      {products.map((prod) => {
                        const key = `${cust.id}:${prod.id}`
                        const currentVal = quantities[key] ?? 0
                        const isSpecial =
                          cust.specialRates && cust.specialRates[prod.id] !== undefined

                        return (
                          <TableCell key={prod.id} className="p-1.5 text-center">
                            <div className="relative inline-block w-20">
                              <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="500"
                                disabled={isMonthClosed}
                                placeholder="0"
                                value={currentVal > 0 ? currentVal : ""}
                                onChange={(e) => {
                                  const parsed = parseFloat(e.target.value) || 0
                                  handleQuantityChange(cust.id, prod.id, parsed)
                                }}
                                className={`h-8 text-center font-bold text-sm transition-all ${
                                  currentVal > 0
                                    ? "border-primary bg-primary/10 text-primary focus-visible:ring-primary shadow-xs"
                                    : "border-border/60 text-muted-foreground"
                                }`}
                              />
                              {isSpecial && (
                                <span
                                  className="absolute -top-1 -right-1 size-2 rounded-full bg-blue-500"
                                  title={`Custom rate: ${formatINR(cust.specialRates[prod.id])}`}
                                />
                              )}
                            </div>
                          </TableCell>
                        )
                      })}

                      {/* Row Total */}
                      <TableCell className="text-right font-extrabold text-sm py-2.5">
                        <span
                          className={
                            hasOrder
                              ? "text-primary"
                              : "text-muted-foreground/60"
                          }
                        >
                          {formatINR(rowTotal)}
                        </span>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>

            {/* Matrix Footer with Column Totals */}
            <tfoot className="bg-muted/70 font-bold border-t-2 border-border">
              <TableRow>
                <TableCell className="text-xs uppercase font-extrabold text-foreground py-3">
                  Product Totals
                </TableCell>
                {products.map((prod) => {
                  const colTotal = calculations.productTotals[prod.id]?.totalQuantity ?? 0
                  return (
                    <TableCell
                      key={prod.id}
                      className="text-center font-extrabold text-sm text-foreground py-3"
                    >
                      {colTotal > 0 ? (
                        <div className="flex flex-col items-center">
                          <span>{colTotal}</span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            {prod.unit}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground/40 text-xs">—</span>
                      )}
                    </TableCell>
                  )
                })}
                <TableCell className="text-right text-base font-black text-primary py-3">
                  {formatINR(calculations.grandTotalPaise)}
                </TableCell>
              </TableRow>
            </tfoot>
          </Table>
        </div>

        {/* 2. Mobile Stepper Cards (Visible on small screens < md) */}
        <div className="md:hidden space-y-3">
          {filteredCustomers.length === 0 ? (
            <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
              No customers found.
            </div>
          ) : (
            filteredCustomers.map((cust) => {
              const rowTotal = calculations.customerTotals[cust.id]?.totalPaise ?? 0
              const hasOrder = rowTotal > 0

              return (
                <Card
                  key={cust.id}
                  className={`overflow-hidden transition-all shadow-xs ${
                    hasOrder
                      ? "border-primary/40 bg-card"
                      : "border-border/80 bg-card/60"
                  }`}
                >
                  <CardHeader className="p-3.5 pb-2 border-b bg-muted/20 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-foreground">
                        {cust.name}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {cust.phone} {cust.area ? `• ${cust.area}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-muted-foreground block">Customer Total</span>
                      <span className="text-base font-extrabold text-primary">
                        {formatINR(rowTotal)}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="p-3 space-y-3">
                    {products.map((prod) => {
                      const key = `${cust.id}:${prod.id}`
                      const currentVal = quantities[key] ?? 0
                      const rate = getEffectiveRate(cust, prod.id)
                      const lineTotal = Math.round(currentVal * rate)

                      return (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between gap-2 py-1.5 border-b last:border-b-0 border-border/40"
                        >
                          {/* Product Label */}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate text-foreground">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatINR(rate)} / {prod.unit}
                              {lineTotal > 0 && (
                                <span className="ml-2 font-bold text-foreground">
                                  = {formatINR(lineTotal)}
                                </span>
                              )}
                            </p>
                          </div>

                          {/* Stepper Controls */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={isMonthClosed || currentVal <= 0}
                              onClick={() =>
                                handleQuantityChange(cust.id, prod.id, currentVal - 0.5)
                              }
                              className="size-8 rounded-lg"
                            >
                              <Minus className="size-3.5" />
                            </Button>

                            <Input
                              type="number"
                              step="0.5"
                              min="0"
                              max="500"
                              disabled={isMonthClosed}
                              value={currentVal > 0 ? currentVal : ""}
                              placeholder="0"
                              onChange={(e) => {
                                const parsed = parseFloat(e.target.value) || 0
                                handleQuantityChange(cust.id, prod.id, parsed)
                              }}
                              className="w-14 h-8 text-center font-bold text-sm p-1"
                            />

                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={isMonthClosed || currentVal >= 500}
                              onClick={() =>
                                handleQuantityChange(cust.id, prod.id, currentVal + 0.5)
                              }
                              className="size-8 rounded-lg"
                            >
                              <Plus className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>

        {/* Sticky Live Auto-Calculation Footer */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 border-t border-border/80 backdrop-blur-md shadow-2xl p-3 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            {/* Status indicator & Summary */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {isOffline ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    <WifiOff className="size-3.5" />
                    <span>Offline (Paused)</span>
                  </span>
                ) : saveStatus === "saving" ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Autosaving...</span>
                  </span>
                ) : isDirty ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                    <span>Unsaved changes</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    <span>All orders saved</span>
                  </span>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2 border-l pl-3 text-xs text-muted-foreground">
                <span>{calculations.activeCustomersCount} Active Customers</span>
              </div>
            </div>

            {/* Total Billing & Save Day Button */}
            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block leading-tight">
                  Grand Total
                </span>
                <span className="text-lg sm:text-xl font-black text-primary leading-tight">
                  {formatINR(calculations.grandTotalPaise)}
                </span>
              </div>

              <Button
                size="default"
                disabled={isOffline || isMonthClosed || saveStatus === "saving" || !isDirty}
                onClick={() => executeSave(true)}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md h-10 px-4"
                title={isOffline ? "Cannot save while offline" : "Save daily orders to database"}
              >
                {saveStatus === "saving" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>Save Day</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Customer Dialog */}
        <QuickCustomerDialog
          open={quickCustomerOpen}
          onOpenChange={setQuickCustomerOpen}
          onCustomerCreated={(newCust) => {
            setCustomerList((prev) => [
              {
                id: newCust.id,
                name: newCust.name,
                phone: newCust.phone,
                area: newCust.area,
                city: "Pune",
                specialRates: {},
              },
              ...prev,
            ])
          }}
        />

        {/* Daily Summary Dialog */}
        <DailySummaryDialog
          open={summaryOpen}
          onOpenChange={setSummaryOpen}
          date={date}
          productSummaries={calculations.productSummaries}
          activeCustomersCount={calculations.activeCustomersCount}
          totalBilling={calculations.grandTotalPaise}
          onPrint={handlePrint}
        />
      </div>
    </div>
  )
}
