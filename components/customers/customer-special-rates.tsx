"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  saveCustomerSpecialRateAction,
  deleteCustomerSpecialRateAction,
} from "@/server/actions/customers"
import { formatINR, rupeesToPaise, paiseToRupees } from "@/lib/money"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tag, Save, RotateCcw, Loader2 } from "lucide-react"

interface SpecialRateItem {
  productId: string
  productName: string
  unit: string
  defaultRate: number // in paise
  specialRate: number | null // in paise
}

interface CustomerSpecialRatesProps {
  customerId: string
  rates: SpecialRateItem[]
}

export function CustomerSpecialRates({
  customerId,
  rates,
}: CustomerSpecialRatesProps) {
  const [rateList, setRateList] = React.useState(rates)
  const [prevRates, setPrevRates] = React.useState(rates)
  const [editingValues, setEditingValues] = React.useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const r of rates) {
      if (r.specialRate !== null) {
        initial[r.productId] = paiseToRupees(r.specialRate).toString()
      }
    }
    return initial
  })
  const [savingId, setSavingId] = React.useState<string | null>(null)
  const [, startTransition] = React.useTransition()

  if (rates !== prevRates) {
    setPrevRates(rates)
    setRateList(rates)
  }

  function handleRateChange(productId: string, val: string) {
    setEditingValues((prev) => ({ ...prev, [productId]: val }))
  }

  function handleSaveSpecialRate(productId: string) {
    const rawVal = editingValues[productId]
    const paise = rupeesToPaise(rawVal || "0")

    if (paise <= 0) {
      toast.error("Please enter a valid rate greater than zero")
      return
    }

    setSavingId(productId)
    startTransition(async () => {
      const res = await saveCustomerSpecialRateAction({
        customerId,
        productId,
        specialRate: paise,
      })

      setSavingId(null)
      if (res.ok) {
        toast.success("Special rate saved for this customer")
        setRateList((prev) =>
          prev.map((r) =>
            r.productId === productId ? { ...r, specialRate: paise } : r
          )
        )
      } else {
        toast.error(res.error)
      }
    })
  }

  function handleRemoveOverride(productId: string) {
    setSavingId(productId)
    startTransition(async () => {
      const res = await deleteCustomerSpecialRateAction(customerId, productId)
      setSavingId(null)
      if (res.ok) {
        toast.success("Special rate override removed; reverted to default rate")
        setRateList((prev) =>
          prev.map((r) =>
            r.productId === productId ? { ...r, specialRate: null } : r
          )
        )
        setEditingValues((prev) => {
          const next = { ...prev }
          delete next[productId]
          return next
        })
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-bold flex items-center gap-2">
          <Tag className="size-4 text-primary" />
          <span>Customer Custom Price Overrides</span>
        </h3>
        <p className="text-xs text-muted-foreground">
          Override standard dairy product rates specifically for this customer.
          Past daily order records will not be affected.
        </p>
      </div>

      <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="font-bold text-xs uppercase">Product</TableHead>
              <TableHead className="font-bold text-xs uppercase">Unit</TableHead>
              <TableHead className="font-bold text-xs uppercase">Default Rate</TableHead>
              <TableHead className="font-bold text-xs uppercase w-48">Special Rate (₹)</TableHead>
              <TableHead className="font-bold text-xs uppercase text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rateList.map((item) => {
              const isOverridden = item.specialRate !== null
              const isSaving = savingId === item.productId
              const currentInput =
                editingValues[item.productId] ??
                (isOverridden ? paiseToRupees(item.specialRate!).toString() : "")

              return (
                <TableRow key={item.productId} className="hover:bg-muted/30">
                  <TableCell className="font-semibold text-foreground">
                    <div className="flex items-center gap-2">
                      <span>{item.productName}</span>
                      {isOverridden && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        >
                          Custom Rate
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs font-medium">
                    {item.unit}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-medium text-sm">
                    {formatINR(item.defaultRate)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">₹</span>
                      <Input
                        type="number"
                        step="0.5"
                        placeholder={paiseToRupees(item.defaultRate).toString()}
                        value={currentInput}
                        onChange={(e) =>
                          handleRateChange(item.productId, e.target.value)
                        }
                        className="h-8 text-sm max-w-[120px]"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="default"
                        disabled={isSaving || !currentInput}
                        onClick={() => handleSaveSpecialRate(item.productId)}
                        className="h-8 gap-1 px-2.5 text-xs font-semibold"
                      >
                        {isSaving ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Save className="size-3.5" />
                        )}
                        <span>Save</span>
                      </Button>

                      {isOverridden && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isSaving}
                          onClick={() => handleRemoveOverride(item.productId)}
                          title="Revert to standard rate"
                          className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
                        >
                          <RotateCcw className="size-3.5 mr-1" />
                          <span>Reset</span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
