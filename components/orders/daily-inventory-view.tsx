"use client"

import * as React from "react"
import { useState, useMemo, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Save,
  Copy,
  Package,
  Layers,
  Sparkles,
  Search,
  CheckCircle2,
  Loader2,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money"
import { formatDisplayDate, todayIST } from "@/lib/dates"
import { parseISO, subDays, addDays, format } from "date-fns"
import { toast } from "sonner"
import {
  saveDailyInventoryAction,
  copyYesterdayInventoryAction,
} from "@/server/actions/inventory"
import type { DailyInventoryPayload } from "@/server/queries/inventory"

interface DailyInventoryViewProps {
  initialData: DailyInventoryPayload
}

export function DailyInventoryView({ initialData }: DailyInventoryViewProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState("")

  // Form state: map of productId -> { quantity, rate }
  const [formData, setFormData] = useState<
    Record<string, { quantity: number; rate: number; notes?: string }>
  >(() => {
    const map: Record<string, { quantity: number; rate: number; notes?: string }> = {}
    for (const item of initialData.items) {
      map[item.productId] = {
        quantity: item.quantity,
        rate: item.rate, // in paise
        notes: item.notes,
      }
    }
    return map
  })

  const [hasChanges, setHasChanges] = useState(false)

  // Navigate to adjacent dates
  const navigateDate = (newDate: string) => {
    router.push(`/orders?date=${newDate}`)
  }

  const handlePrevDay = () => {
    const prev = format(subDays(parseISO(initialData.date), 1), "yyyy-MM-dd")
    navigateDate(prev)
  }

  const handleNextDay = () => {
    const next = format(addDays(parseISO(initialData.date), 1), "yyyy-MM-dd")
    navigateDate(next)
  }

  const handleToday = () => {
    navigateDate(todayIST())
  }

  // Handle quantity change
  const handleQuantityChange = (productId: string, val: string) => {
    const num = parseFloat(val)
    const validNum = isNaN(num) || num < 0 ? 0 : num
    setFormData((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        quantity: validNum,
      },
    }))
    setHasChanges(true)
  }

  // Handle rate change (entered in rupees)
  const handleRateChange = (productId: string, val: string) => {
    const num = parseFloat(val)
    const validRatePaise = isNaN(num) || num < 0 ? 0 : rupeesToPaise(num)
    setFormData((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        rate: validRatePaise,
      },
    }))
    setHasChanges(true)
  }

  // Calculate live totals
  const { totalAmountPaise, totalVolume, activeProductsCount } = useMemo(() => {
    let totalAmt = 0
    let totalVol = 0
    let count = 0

    for (const item of initialData.items) {
      const state = formData[item.productId]
      if (state && state.quantity > 0) {
        totalAmt += Math.round(state.quantity * state.rate)
        totalVol += state.quantity
        count++
      }
    }

    return {
      totalAmountPaise: totalAmt,
      totalVolume: totalVol,
      activeProductsCount: count,
    }
  }, [initialData.items, formData])

  // Filtered products list
  const filteredItems = useMemo(() => {
    if (!search.trim()) return initialData.items
    const q = search.toLowerCase()
    return initialData.items.filter(
      (item) => item.name.toLowerCase().includes(q) || item.unit.toLowerCase().includes(q)
    )
  }, [initialData.items, search])

  // Save handler
  const handleSave = () => {
    startTransition(async () => {
      const itemsPayload = initialData.items.map((item) => {
        const state = formData[item.productId]
        return {
          productId: item.productId,
          quantity: state?.quantity || 0,
          rate: state?.rate || item.defaultRate,
          notes: state?.notes,
        }
      })

      const res = await saveDailyInventoryAction({
        date: initialData.date,
        items: itemsPayload,
        syncWithDailyLedger: true,
      })

      if (res.ok) {
        setHasChanges(false)
        toast.success("Daily inventory orders saved successfully!", {
          description: `Total ₹${paiseToRupees(res.data.totalAmountPaise).toLocaleString("en-IN")} automatically recorded in Daily Ledger.`,
        })
        router.refresh()
      } else {
        toast.error("Failed to save inventory orders", { description: res.error })
      }
    })
  }

  // Copy yesterday handler
  const handleCopyYesterday = () => {
    startTransition(async () => {
      const res = await copyYesterdayInventoryAction(initialData.date)
      if (res.ok) {
        toast.success("Copied yesterday's inventory intake!", {
          description: `Loaded ${res.data.savedCount} products.`,
        })
        router.refresh()
      } else {
        toast.error("Cannot copy yesterday's orders", { description: res.error })
      }
    })
  }

  const isToday = initialData.date === todayIST()

  return (
    <div className="space-y-6">
      {/* Top Date & Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card p-4 rounded-xl border border-border shadow-xs">
        {/* Date Selector */}
        <div className="flex items-center gap-2 flex-wrap">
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

            <Input
              type="date"
              value={initialData.date}
              onChange={(e) => {
                if (e.target.value) navigateDate(e.target.value)
              }}
              className="w-40 text-xs h-9 bg-background font-mono cursor-pointer"
            />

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

          {!isToday && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleToday}
              className="text-xs h-9"
            >
              Jump to Today (आज)
            </Button>
          )}

          <Badge variant="outline" className="text-xs py-1 px-2.5 font-medium border-primary/20">
            {formatDisplayDate(initialData.date, { includeDayOfWeek: true })}
          </Badge>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyYesterday}
            disabled={isPending}
            className="text-xs h-9 gap-1.5 shadow-xs"
          >
            <Copy className="size-3.5" />
            <span>Copy Yesterday (कालची खरेदी)</span>
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={isPending}
            className="text-xs h-9 gap-1.5 font-semibold bg-primary text-primary-foreground shadow-xs"
          >
            {isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="size-3.5" />
                <span>Save Today&apos;s Intake (खरेदी जतन करा)</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Cost */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Today&apos;s Material Cost (आजची एकूण खरेदी)
              </span>
              <span className="text-2xl font-bold font-mono text-primary mt-1 block">
                {formatINR(totalAmountPaise)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Sum of all dairy materials bought
              </span>
            </div>
            <div className="size-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Package className="size-5" />
            </div>
          </CardContent>
        </Card>

        {/* Total Quantity */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Total Volume Taken (एकंदर आवक)
              </span>
              <span className="text-2xl font-bold font-mono text-foreground mt-1 block">
                {totalVolume.toFixed(1)} <span className="text-sm font-normal text-muted-foreground">L / Kg</span>
              </span>
              <span className="text-[11px] text-muted-foreground">
                Across {activeProductsCount} products taken today
              </span>
            </div>
            <div className="size-11 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Layers className="size-5" />
            </div>
          </CardContent>
        </Card>

        {/* Sync Status with Daily Ledger */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-muted-foreground block font-medium">
                Daily Ledger Sync (दैनिक हिशोब)
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span className="text-sm font-bold text-foreground font-mono">
                  {formatINR(totalAmountPaise)}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                Automatically recorded as stock purchased
              </span>
            </div>
            <div className="size-11 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <Sparkles className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Inventory Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <span>Dairy Products Daily Intake (दैनिक माल आवक व खरेदी)</span>
              <Badge variant="secondary" className="text-[11px]">
                {initialData.items.length} Products
              </Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              Enter quantity taken for each dairy product. Amount is calculated automatically (Qty × Rate).
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search product (उदा. गाय, पनीर)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 text-xs h-9 bg-background"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="text-xs">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="font-semibold w-12 text-center">#</TableHead>
                  <TableHead className="font-semibold min-w-[200px]">
                    Product Name (उत्पादनाचे नाव व प्रकार)
                  </TableHead>
                  <TableHead className="font-semibold w-24 text-center">
                    Unit (एकक)
                  </TableHead>
                  <TableHead className="font-semibold w-32 text-right">
                    Rate (खरेदी दर ₹)
                  </TableHead>
                  <TableHead className="font-semibold w-36 text-center">
                    Quantity Taken (खरेदी प्रमाण)
                  </TableHead>
                  <TableHead className="font-semibold w-36 text-right pr-6">
                    Total Cost (एकूण रक्कम ₹)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item, idx) => {
                  const state = formData[item.productId]
                  const qty = state?.quantity ?? 0
                  const ratePaise = state?.rate ?? item.defaultRate
                  const itemTotalPaise = Math.round(qty * ratePaise)
                  const rateRupees = paiseToRupees(ratePaise)

                  return (
                    <TableRow
                      key={item.productId}
                      className={qty > 0 ? "bg-primary/5 dark:bg-primary/10" : "hover:bg-muted/30"}
                    >
                      <TableCell className="text-center font-mono text-muted-foreground">
                        {idx + 1}
                      </TableCell>

                      <TableCell className="font-medium">
                        <div className="font-semibold text-foreground text-xs">
                          {item.name}
                        </div>
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {item.unit}
                        </Badge>
                      </TableCell>

                      {/* Rate Input (Rupees) */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <span className="text-muted-foreground font-mono">₹</span>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            value={rateRupees}
                            onChange={(e) => handleRateChange(item.productId, e.target.value)}
                            className="w-20 text-right h-8 text-xs font-mono font-medium"
                          />
                        </div>
                      </TableCell>

                      {/* Quantity Input */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            value={qty === 0 ? "" : qty}
                            placeholder="0"
                            onChange={(e) =>
                              handleQuantityChange(item.productId, e.target.value)
                            }
                            className={`w-24 text-center h-8 text-xs font-mono font-bold ${
                              qty > 0
                                ? "border-primary bg-background ring-1 ring-primary/30"
                                : "text-muted-foreground"
                            }`}
                          />
                        </div>
                      </TableCell>

                      {/* Line Item Total Amount */}
                      <TableCell className="text-right pr-6 font-mono font-bold">
                        {itemTotalPaise > 0 ? (
                          <span className="text-primary text-sm">
                            {formatINR(itemTotalPaise)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground font-normal">₹0</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Table Footer with Total */}
          <div className="p-4 bg-muted/40 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{filteredItems.length}</strong> products • Total materials today:{" "}
              <strong className="text-foreground">{totalVolume.toFixed(1)} L/Kg</strong>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-[11px] text-muted-foreground block font-medium">
                  Total Today&apos;s Purchase (एकूण खरेदी खर्च):
                </span>
                <span className="text-xl font-bold font-mono text-primary">
                  {formatINR(totalAmountPaise)}
                </span>
              </div>

              <Button
                size="sm"
                onClick={handleSave}
                disabled={isPending}
                className="text-xs h-9 px-4 font-semibold bg-primary text-primary-foreground shadow-xs"
              >
                {isPending ? (
                  <Loader2 className="size-3.5 animate-spin mr-1.5" />
                ) : (
                  <Save className="size-3.5 mr-1.5" />
                )}
                <span>Save Orders (जतन करा)</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
