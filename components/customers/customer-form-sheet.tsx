"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
  FormDescription,
} from "@/components/ui/form"
import { createCustomerSchema, type CreateCustomerInput } from "@/lib/validations"
import { createCustomerAction, updateCustomerAction } from "@/server/actions/customers"
import { rupeesToPaise, paiseToRupees } from "@/lib/money"
import { User, Phone, MapPin, IndianRupee, Languages, Loader2 } from "lucide-react"

interface CustomerFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer?: {
    id: string
    name: string
    phone: string
    alternatePhone: string | null
    email: string | null
    addressLine1: string | null
    addressLine2: string | null
    area: string | null
    city: string | null
    pincode: string | null
    language: "en" | "hi" | "mr"
    isActive: boolean
    openingBalance: number // in paise
    notes: string | null
  } | null
  onSuccess?: () => void
}

export function CustomerFormSheet({
  open,
  onOpenChange,
  customer,
  onSuccess,
}: CustomerFormSheetProps) {
  const [isPending, startTransition] = React.useTransition()
  const isEditing = Boolean(customer?.id)

  const form = useForm({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      name: "",
      phone: "",
      alternatePhone: "",
      email: "",
      addressLine1: "",
      addressLine2: "",
      area: "",
      city: "Pune",
      pincode: "",
      language: "en" as const,
      isActive: true,
      openingBalance: 0,
      notes: "",
    },
  })

  React.useEffect(() => {
    if (customer) {
      form.reset({
        name: customer.name,
        phone: customer.phone,
        alternatePhone: customer.alternatePhone || "",
        email: customer.email || "",
        addressLine1: customer.addressLine1 || "",
        addressLine2: customer.addressLine2 || "",
        area: customer.area || "",
        city: customer.city || "Pune",
        pincode: customer.pincode || "",
        language: customer.language,
        isActive: customer.isActive,
        openingBalance: customer.openingBalance,
        notes: customer.notes || "",
      })
    } else {
      form.reset({
        name: "",
        phone: "",
        alternatePhone: "",
        email: "",
        addressLine1: "",
        addressLine2: "",
        area: "",
        city: "Pune",
        pincode: "",
        language: "en",
        isActive: true,
        openingBalance: 0,
        notes: "",
      })
    }
  }, [customer, form])

  function onSubmit(values: CreateCustomerInput) {
    startTransition(async () => {
      try {
        if (isEditing && customer?.id) {
          const res = await updateCustomerAction({
            id: customer.id,
            ...values,
          })
          if (res.ok) {
            toast.success("Customer profile updated successfully")
            onOpenChange(false)
            onSuccess?.()
          } else {
            toast.error(res.error)
          }
        } else {
          const res = await createCustomerAction(values)
          if (res.ok) {
            toast.success(`Customer "${values.name}" created successfully`)
            onOpenChange(false)
            form.reset()
            onSuccess?.()
          } else {
            toast.error(res.error)
          }
        }
      } catch {
        toast.error("Failed to save customer")
      }
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto p-6">
        <SheetHeader className="pb-4 border-b">
          <SheetTitle className="text-xl font-bold flex items-center gap-2">
            <User className="size-5 text-primary" />
            <span>{isEditing ? "Edit Customer Profile" : "Add New Customer"}</span>
          </SheetTitle>
          <SheetDescription>
            {isEditing
              ? "Update customer details, contact numbers, and delivery address"
              : "Register a new customer for daily milk delivery and monthly khata billing"}
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 pt-4">
            {/* Primary Details */}
            <div className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <User className="size-3.5" />
                <span>Basic Information</span>
              </h4>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Rajesh Patil" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1">
                        <Phone className="size-3.5" />
                        <span>Phone / WhatsApp *</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="10-digit number (e.g. 9822012345)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="alternatePhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alternate Phone</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Optional secondary phone"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="customer@gmail.com"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1">
                        <Languages className="size-3.5" />
                        <span>Reminder Language</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="en">English (Default)</SelectItem>
                          <SelectItem value="hi">हिंदी (Hindi)</SelectItem>
                          <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <MapPin className="size-3.5" />
                <span>Delivery Address</span>
              </h4>

              <FormField
                control={form.control}
                name="addressLine1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>House / Flat / Society</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Flat 402, Sai Heritage"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField
                  control={form.control}
                  name="area"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Area / Colony</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Kothrud"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="Pune" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pincode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pincode</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="411038"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Opening Balance & Notes */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <IndianRupee className="size-3.5" />
                <span>Ledger & Notes</span>
              </h4>

              <FormField
                control={form.control}
                name="openingBalance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Opening Balance (₹)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={paiseToRupees(field.value || 0)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0
                          field.onChange(rupeesToPaise(val))
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      Starting pending balance carried from earlier registers (in Rupees).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivery Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g. Leave milk packet at doorstep; dog at home; morning 6 AM"
                        rows={2}
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <SheetFooter className="pt-4 border-t gap-2 sm:justify-end">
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
                <span>{isEditing ? "Save Changes" : "Create Customer"}</span>
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}
