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
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { createCustomerSchema, type CreateCustomerInput } from "@/lib/validations"
import { createCustomerAction } from "@/server/actions/customers"
import { UserPlus, Loader2 } from "lucide-react"

interface QuickCustomerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCustomerCreated: (newCustomer: { id: string; name: string; phone: string; area: string | null }) => void
}

export function QuickCustomerDialog({
  open,
  onOpenChange,
  onCustomerCreated,
}: QuickCustomerDialogProps) {
  const [isPending, startTransition] = React.useTransition()

  const form = useForm({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      name: "",
      phone: "",
      area: "",
      city: "Pune",
      language: "en" as const,
      isActive: true,
      openingBalance: 0,
    },
  })

  function onSubmit(values: CreateCustomerInput) {
    startTransition(async () => {
      try {
        const res = await createCustomerAction(values)
        if (res.ok) {
          toast.success(`Customer "${values.name}" added to today's order sheet`)
          onCustomerCreated({
            id: res.data.id,
            name: values.name,
            phone: values.phone,
            area: values.area || null,
          })
          form.reset()
          onOpenChange(false)
        } else {
          toast.error(res.error)
        }
      } catch {
        toast.error("Failed to create customer")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-5 text-primary" />
            <span>Quick Add Customer</span>
          </DialogTitle>
          <DialogDescription>
            Quickly register a new customer and start entering today&apos;s order immediately.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Nilesh Kulkarni" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number (10 Digits) *</FormLabel>
                  <FormControl>
                    <Input placeholder="9822012345" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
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
                <span>Add Customer</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
