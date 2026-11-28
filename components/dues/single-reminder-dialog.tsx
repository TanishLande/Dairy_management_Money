"use client"

import { useState, useTransition } from "react"
import {
  Share2,
  ExternalLink,
  Loader2,
  Send,
} from "lucide-react"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/money"
import { buildWhatsAppLink } from "@/lib/khata"
import { sendSingleReminderAction, logReminderAction } from "@/server/actions/messaging"
import type { CustomerDueRow } from "@/lib/dues"

export interface SingleReminderCustomer {
  customerId: string
  name: string
  phone: string
  area?: string | null
  language: "en" | "hi" | "mr"
  pendingBalance: number
  totalBilled?: number
  totalPaid?: number
  daysOverdue?: number
  ageingBucket?: string
}

interface SingleReminderDialogProps {
  customer: SingleReminderCustomer
  monthKey: string
  defaultMessage: string
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export function SingleReminderDialog({
  customer,
  monthKey,
  defaultMessage,
  trigger,
  onSuccess,
}: SingleReminderDialogProps) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState(defaultMessage)
  const [isPending, startTransition] = useTransition()

  const handleOpenWhatsApp = async () => {
    const waUrl = buildWhatsAppLink(customer.phone, message)
    window.open(waUrl, "_blank", "noopener,noreferrer")

    try {
      await logReminderAction({
        customerId: customer.customerId,
        month: monthKey,
        channel: "WHATSAPP",
        message,
        amountDue: customer.pendingBalance,
        status: "OPENED",
      })
      toast.success(`WhatsApp reminder opened for ${customer.name}`)
      setOpen(false)
      onSuccess?.()
    } catch (err) {
      console.warn("Failed to log reminder:", err)
    }
  }

  const handleSendViaApi = () => {
    startTransition(async () => {
      try {
        const res = await sendSingleReminderAction({
          customerId: customer.customerId,
          month: monthKey,
          channel: "WHATSAPP",
          message,
          amountDue: customer.pendingBalance,
          phone: customer.phone,
          customerName: customer.name,
        })

        if (res.ok) {
          if (res.data.waUrl) {
            window.open(res.data.waUrl, "_blank", "noopener,noreferrer")
          }
          toast.success(`Reminder sent to ${customer.name}`)
          setOpen(false)
          onSuccess?.()
        } else {
          toast.error("Failed to send reminder", { description: res.error })
        }
      } catch (err) {
        toast.error("An error occurred", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={trigger ? (
        trigger as React.ReactElement
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] gap-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
        >
          <Share2 className="size-3" />
          <span>Remind</span>
        </Button>
      )} />

      <SheetContent side="right" className="w-full sm:max-w-md md:max-w-lg flex flex-col p-0 h-full">
        <SheetHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between pr-6">
            <SheetTitle className="text-base font-bold flex items-center gap-2">
              <Share2 className="size-4 text-emerald-600" />
              <span>Send Payment Reminder</span>
            </SheetTitle>
            <Badge variant="outline" className="text-[10px] uppercase font-semibold">
              Lang: {customer.language}
            </Badge>
          </div>
          <SheetDescription className="text-xs">
            Customer: <strong className="text-foreground">{customer.name}</strong> • Phone:{" "}
            <span className="font-mono">{customer.phone}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Balance Card */}
          <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/40 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Pending Balance Due</span>
              <span className="text-lg font-bold text-rose-600 dark:text-rose-400 font-mono">
                {formatINR(customer.pendingBalance)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block text-[11px]">Overdue Duration</span>
              <span className="font-semibold text-foreground">
                {customer.daysOverdue !== undefined ? `${customer.daysOverdue} days` : "Current Month"} {customer.ageingBucket ? `(${customer.ageingBucket})` : ""}
              </span>
            </div>
          </div>

          {/* Message Editor */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Message Text (Editable)</span>
              <button
                type="button"
                onClick={() => setMessage(defaultMessage)}
                className="text-[10px] text-primary hover:underline cursor-pointer"
              >
                Reset to Template
              </button>
            </label>
            <Textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="text-xs font-sans leading-relaxed resize-none p-3.5 bg-background"
            />
          </div>
        </div>

        <SheetFooter className="p-4 border-t bg-muted/20 gap-2 sm:gap-0 flex-col sm:flex-row justify-between">
          <SheetClose render={
            <Button variant="outline" size="sm" className="text-xs">
              Cancel
            </Button>
          } />

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSendViaApi}
              disabled={isPending}
              className="gap-1.5 text-xs font-medium"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5 text-blue-600" />
                  <span>Send via API</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenWhatsApp}
              disabled={isPending}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs"
            >
              <ExternalLink className="size-3.5" />
              <span>Open WhatsApp (wa.me)</span>
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
