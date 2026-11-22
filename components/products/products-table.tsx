"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Save,
  Edit,
  Info,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  updateProductRateAction,
  updateProductUnitAction,
  toggleProductActiveAction,
  reorderProductAction,
} from "@/server/actions/products"
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money"
import { ProductFormDialog } from "./product-form-dialog"
import type { ProductItem } from "@/server/queries/products"

interface ProductsTableProps {
  initialProducts: ProductItem[]
}

export function ProductsTable({ initialProducts }: ProductsTableProps) {
  const [productList, setProductList] = React.useState<ProductItem[]>(initialProducts)
  const [prevProducts, setPrevProducts] = React.useState(initialProducts)
  const [editingRates, setEditingRates] = React.useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const p of initialProducts) {
      initial[p.id] = paiseToRupees(p.defaultRate).toString()
    }
    return initial
  })
  const [savingRateId, setSavingRateId] = React.useState<string | null>(null)
  const [isPending, startTransition] = React.useTransition()

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingProduct, setEditingProduct] = React.useState<ProductItem | null>(null)

  if (initialProducts !== prevProducts) {
    setPrevProducts(initialProducts)
    setProductList(initialProducts)
  }

  function handleRateInputChange(id: string, value: string) {
    setEditingRates((prev) => ({ ...prev, [id]: value }))
  }

  function handleSaveRate(product: ProductItem) {
    const rawVal = editingRates[product.id]
    const paise = rupeesToPaise(rawVal || "0")

    if (paise < 100) {
      toast.error("Rate must be at least ₹1.00 (100 paise)")
      return
    }

    if (paise === product.defaultRate) {
      return
    }

    setSavingRateId(product.id)
    startTransition(async () => {
      // Optimistic update
      setProductList((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, defaultRate: paise } : p))
      )

      const res = await updateProductRateAction(product.id, paise)
      setSavingRateId(null)

      if (res.ok) {
        toast.success(`Updated rate for "${product.name}" to ${formatINR(paise)}. Past orders remain unchanged.`)
      } else {
        toast.error(res.error)
        // Rollback
        setProductList((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, defaultRate: product.defaultRate } : p
          )
        )
      }
    })
  }

  function handleUnitChange(product: ProductItem, unit: "LITRE" | "KG" | "PIECE" | "PACKET") {
    startTransition(async () => {
      setProductList((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, unit } : p))
      )

      const res = await updateProductUnitAction(product.id, unit)
      if (res.ok) {
        toast.success(`Updated unit for "${product.name}" to ${unit}`)
      } else {
        toast.error(res.error)
        setProductList((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, unit: product.unit } : p))
        )
      }
    })
  }

  function handleToggleActive(product: ProductItem, nextActive: boolean) {
    startTransition(async () => {
      setProductList((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isActive: nextActive } : p))
      )

      const res = await toggleProductActiveAction(product.id, nextActive)
      if (res.ok) {
        toast.success(
          nextActive
            ? `Product "${product.name}" is now active in daily order entry`
            : `Product "${product.name}" deactivated`
        )
      } else {
        toast.error(res.error)
        setProductList((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, isActive: product.isActive } : p
          )
        )
      }
    })
  }

  function handleReorder(index: number, direction: "up" | "down") {
    const targetIndex = direction === "up" ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= productList.length) return

    const product = productList[index]
    const targetProduct = productList[targetIndex]

    startTransition(async () => {
      // Optimistic swap
      const reordered = [...productList]
      reordered[index] = targetProduct
      reordered[targetIndex] = product
      setProductList(reordered)

      const res = await reorderProductAction(product.id, direction)
      if (res.ok) {
        toast.success(`Moved "${product.name}" ${direction}`)
      } else {
        toast.error(res.error)
        setProductList(productList)
      }
    })
  }

  return (
    <div className="space-y-4">
      {/* Top Banner & Add Product */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-800/40 px-3 py-2 rounded-lg max-w-xl">
          <Info className="size-4 text-blue-600 shrink-0" />
          <span>
            <b>Rate Protection:</b> Changing a product rate applies strictly to future orders.
            All historical customer orders preserve the exact rate locked at time of order entry.
          </span>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingProduct(null)
            setIsDialogOpen(true)
          }}
          className="gap-1.5 shadow-xs font-semibold shrink-0"
        >
          <Plus className="size-4" />
          <span>Add Dairy Product</span>
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="font-bold text-xs uppercase w-20 text-center">Order</TableHead>
              <TableHead className="font-bold text-xs uppercase">Product Name</TableHead>
              <TableHead className="font-bold text-xs uppercase w-36">Unit</TableHead>
              <TableHead className="font-bold text-xs uppercase w-48">Standard Rate (₹)</TableHead>
              <TableHead className="font-bold text-xs uppercase w-32 text-center">Active</TableHead>
              <TableHead className="font-bold text-xs uppercase text-right w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productList.map((product, index) => {
              const currentInput =
                editingRates[product.id] ?? paiseToRupees(product.defaultRate).toString()
              const isDirty =
                rupeesToPaise(currentInput || "0") !== product.defaultRate
              const isSaving = savingRateId === product.id

              return (
                <TableRow
                  key={product.id}
                  className={`hover:bg-muted/30 transition-colors ${
                    !product.isActive ? "opacity-60 bg-muted/10" : ""
                  }`}
                >
                  {/* Reorder Buttons */}
                  <TableCell className="text-center p-2">
                    <div className="flex items-center justify-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={index === 0 || isPending}
                        onClick={() => handleReorder(index, "up")}
                        title="Move Up"
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={index === productList.length - 1 || isPending}
                        onClick={() => handleReorder(index, "down")}
                        title="Move Down"
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>

                  {/* Product Name */}
                  <TableCell className="font-semibold text-foreground">
                    <div className="flex items-center gap-2">
                      <span>{product.name}</span>
                      {!product.isActive && (
                        <Badge variant="secondary" className="text-[10px]">
                          Inactive
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  {/* Inline Unit Selector */}
                  <TableCell>
                    <Select
                      value={product.unit}
                      onValueChange={(val) => {
                        if (val) {
                          handleUnitChange(product, val as "LITRE" | "KG" | "PIECE" | "PACKET")
                        }
                      }}
                      disabled={isPending}
                    >
                      <SelectTrigger className="h-8 text-xs w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LITRE">Litre (L)</SelectItem>
                        <SelectItem value="KG">Kg (Kg)</SelectItem>
                        <SelectItem value="PIECE">Piece (Pc)</SelectItem>
                        <SelectItem value="PACKET">Packet (Pkt)</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>

                  {/* Inline Editable Rate */}
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">₹</span>
                      <Input
                        type="number"
                        step="0.5"
                        value={currentInput}
                        onChange={(e) =>
                          handleRateInputChange(product.id, e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleSaveRate(product)
                          }
                        }}
                        className={`h-8 text-sm max-w-[100px] font-medium ${
                          isDirty ? "border-amber-500 bg-amber-50/20" : ""
                        }`}
                      />
                      {isDirty && (
                        <Button
                          size="icon"
                          variant="default"
                          disabled={isSaving}
                          onClick={() => handleSaveRate(product)}
                          title="Save updated rate"
                          className="size-8 shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          {isSaving ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Save className="size-3.5" />
                          )}
                        </Button>
                      )}
                    </div>
                  </TableCell>

                  {/* Active Switch Toggle */}
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center">
                      <Switch
                        checked={product.isActive}
                        onCheckedChange={(checked) =>
                          handleToggleActive(product, checked)
                        }
                        disabled={isPending}
                        aria-label={`Toggle active for ${product.name}`}
                      />
                    </div>
                  </TableCell>

                  {/* Edit Full Details */}
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => {
                        setEditingProduct(product)
                        setIsDialogOpen(true)
                      }}
                      title="Edit product"
                    >
                      <Edit className="size-4 text-muted-foreground hover:text-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <ProductFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        product={editingProduct}
      />
    </div>
  )
}
