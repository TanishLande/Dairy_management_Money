"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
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
import { Printer, Package, IndianRupee, Users } from "lucide-react"
import type { DailyOrderProduct } from "@/server/queries/orders"

interface ProductSummary {
  product: DailyOrderProduct
  totalQuantity: number
  totalAmount: number // in paise
}

interface DailySummaryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
  productSummaries: ProductSummary[]
  activeCustomersCount: number
  totalBilling: number // in paise
  onPrint: () => void
}

export function DailySummaryDialog({
  open,
  onOpenChange,
  date,
  productSummaries,
  activeCustomersCount,
  totalBilling,
  onPrint,
}: DailySummaryDialogProps) {
  const activeProducts = productSummaries.filter((p) => p.totalQuantity > 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Package className="size-5 text-primary" />
            <span>Daily Dairy Dispatch & Production Summary</span>
          </DialogTitle>
          <DialogDescription>
            Preparation stock quantities required for {formatDisplayDate(date, { includeDayOfWeek: true })}
          </DialogDescription>
        </DialogHeader>

        {/* High-level KPIs */}
        <div className="grid grid-cols-3 gap-3 py-2">
          <div className="rounded-lg border bg-muted/30 p-3 text-center">
            <span className="text-xs text-muted-foreground flex items-center justify-center gap-1">
              <Users className="size-3.5" /> Customers
            </span>
            <span className="text-xl font-bold text-foreground mt-0.5 block">
              {activeCustomersCount}
            </span>
          </div>

          <div className="rounded-lg border bg-muted/30 p-3 text-center">
            <span className="text-xs text-muted-foreground flex items-center justify-center gap-1">
              <Package className="size-3.5" /> Products Ordered
            </span>
            <span className="text-xl font-bold text-foreground mt-0.5 block">
              {activeProducts.length}
            </span>
          </div>

          <div className="rounded-lg border bg-primary/10 border-primary/20 p-3 text-center">
            <span className="text-xs text-primary font-medium flex items-center justify-center gap-1">
              <IndianRupee className="size-3.5" /> Total Billing
            </span>
            <span className="text-xl font-extrabold text-primary mt-0.5 block">
              {formatINR(totalBilling)}
            </span>
          </div>
        </div>

        {/* Stock Requirements Table */}
        <div className="rounded-lg border overflow-hidden mt-2">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="font-bold text-xs uppercase">Dairy Product</TableHead>
                <TableHead className="font-bold text-xs uppercase text-right">Production Quantity</TableHead>
                <TableHead className="font-bold text-xs uppercase text-right">Total Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-sm text-muted-foreground">
                    No quantities entered for this date yet.
                  </TableCell>
                </TableRow>
              ) : (
                activeProducts.map(({ product, totalQuantity, totalAmount }) => (
                  <TableRow key={product.id} className="hover:bg-muted/30">
                    <TableCell className="font-semibold text-sm">
                      {product.name}
                    </TableCell>
                    <TableCell className="text-right font-extrabold text-base text-foreground">
                      {totalQuantity}{" "}
                      <span className="text-xs font-semibold text-muted-foreground">
                        {product.unit}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium text-sm text-muted-foreground">
                      {formatINR(totalAmount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <DialogFooter className="pt-3 border-t gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>

          <Button
            type="button"
            onClick={() => {
              onOpenChange(false)
              onPrint()
            }}
            className="gap-2 bg-primary text-primary-foreground shadow-xs font-semibold"
          >
            <Printer className="size-4" />
            <span>Print Delivery Run-Sheet</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
