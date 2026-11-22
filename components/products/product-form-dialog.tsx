"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { createProductSchema, type CreateProductInput } from "@/lib/validations"
import { createProductAction, updateProductAction } from "@/server/actions/products"
import { rupeesToPaise, paiseToRupees } from "@/lib/money"
import { Package, Loader2 } from "lucide-react"

interface ProductFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: {
    id: string
    name: string
    unit: "LITRE" | "KG" | "PIECE" | "PACKET"
    defaultRate: number // in paise
    isActive: boolean
    sortOrder: number
  } | null
  onSuccess?: () => void
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: ProductFormDialogProps) {
  const [isPending, startTransition] = React.useTransition()
  const isEditing = Boolean(product?.id)

  const form = useForm({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      unit: "LITRE" as const,
      defaultRate: 6000, // ₹60.00
      isActive: true,
      sortOrder: 0,
    },
  })

  React.useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        unit: product.unit,
        defaultRate: product.defaultRate,
        isActive: product.isActive,
        sortOrder: product.sortOrder,
      })
    } else {
      form.reset({
        name: "",
        unit: "LITRE",
        defaultRate: 6000,
        isActive: true,
        sortOrder: 0,
      })
    }
  }, [product, form])

  function onSubmit(values: CreateProductInput) {
    startTransition(async () => {
      try {
        if (isEditing && product?.id) {
          const res = await updateProductAction({
            id: product.id,
            ...values,
          })
          if (res.ok) {
            toast.success(`Product "${values.name}" updated successfully`)
            onOpenChange(false)
            onSuccess?.()
          } else {
            toast.error(res.error)
          }
        } else {
          const res = await createProductAction(values)
          if (res.ok) {
            toast.success(`Product "${values.name}" created successfully`)
            onOpenChange(false)
            form.reset()
            onSuccess?.()
          } else {
            toast.error(res.error)
          }
        }
      } catch {
        toast.error("Failed to save product")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="size-5 text-primary" />
            <span>{isEditing ? "Edit Dairy Product" : "Add Dairy Product"}</span>
          </DialogTitle>
          <DialogDescription>
            Configure product catalog details and standard selling rate.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Cow Milk (गाय का दूध)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Measurement Unit *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="LITRE">Litre (L)</SelectItem>
                        <SelectItem value="KG">Kilogram (Kg)</SelectItem>
                        <SelectItem value="PIECE">Piece (Pc)</SelectItem>
                        <SelectItem value="PACKET">Packet (Pkt)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="defaultRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selling Rate (₹) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.5"
                        placeholder="60.00"
                        value={paiseToRupees(field.value || 0)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0
                          field.onChange(rupeesToPaise(val))
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4 border-t gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="gap-2">
                {isPending && <Loader2 className="size-4 animate-spin" />}
                <span>{isEditing ? "Save Changes" : "Create Product"}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
