"use client"

import { useState, useTransition } from "react"
import {
  Send,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  User,
  MessageSquare,
  Loader2,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { formatINR } from "@/lib/money"
import { buildWhatsAppLink } from "@/lib/khata"
import { logReminderAction, sendBulkRemindersAction } from "@/server/actions/messaging"
import type { ReminderRecipientCandidate } from "@/server/queries/messaging"

interface BulkReminderDialogProps {
  recipients: ReminderRecipientCandidate[]
  monthKey: string
  cooldownDays: number
  trigger?: React.ReactNode
  onComplete?: () => void
}

export function BulkReminderDialog({
  recipients,
  monthKey,
  cooldownDays,
  trigger,
  onComplete,
}: BulkReminderDialogProps) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<"SELECT" | "QUEUE" | "API_PROGRESS">("SELECT")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    // Select eligible candidates by default
    return new Set(recipients.filter((r) => r.eligible).map((r) => r.customerId))
  })
  const [expandedPreviewId, setExpandedPreviewId] = useState<string | null>(null)

  // Queue state for wa.me
  const [queueIndex, setQueueIndex] = useState(0)
  const [sentLogIds, setSentLogIds] = useState<Set<string>>(new Set())

  // API progress state
  const [isApiPending, startApiTransition] = useTransition()
  const [apiResult, setApiResult] = useState<{ sentCount: number; failedCount: number } | null>(null)

  const selectedRecipients = recipients.filter((r) => selectedIds.has(r.customerId))
  const totalSelectedPending = selectedRecipients.reduce((sum, r) => sum + r.pendingPaise, 0)

  const toggleSelectAll = () => {
    if (selectedIds.size === recipients.filter((r) => r.eligible).length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(recipients.filter((r) => r.eligible).map((r) => r.customerId)))
    }
  }

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  // Queue handlers for wa.me
  const currentQueueItem = selectedRecipients[queueIndex]

  const handleOpenCurrentWhatsApp = async () => {
    if (!currentQueueItem) return
    const waUrl = buildWhatsAppLink(currentQueueItem.phone, currentQueueItem.renderedMessage)
    window.open(waUrl, "_blank", "noopener,noreferrer")

    // Log as OPENED
    try {
      await logReminderAction({
        customerId: currentQueueItem.customerId,
        month: monthKey,
        channel: "WHATSAPP",
        message: currentQueueItem.renderedMessage,
        amountDue: currentQueueItem.pendingPaise,
        status: "OPENED",
      })
      setSentLogIds((prev) => new Set(prev).add(currentQueueItem.customerId))
    } catch (err) {
      console.warn("Failed to log reminder:", err)
    }
  }

  const handleNextInQueue = () => {
    if (queueIndex < selectedRecipients.length - 1) {
      setQueueIndex(queueIndex + 1)
    } else {
      toast.success("Reminder broadcast queue finished!", {
        description: `Opened ${sentLogIds.size} WhatsApp chats.`,
      })
      setOpen(false)
      onComplete?.()
    }
  }

  const handleStartQueue = () => {
    setQueueIndex(0)
    setSentLogIds(new Set())
    setStep("QUEUE")
  }

  const handleSendViaApi = () => {
    setStep("API_PROGRESS")
    startApiTransition(async () => {
      const payloadRecipients = selectedRecipients.map((r) => ({
        customerId: r.customerId,
        name: r.name,
        phone: r.phone,
        message: r.renderedMessage,
        amountDue: r.pendingPaise,
      }))

      const res = await sendBulkRemindersAction({
        month: monthKey,
        channel: "WHATSAPP",
        recipients: payloadRecipients,
      })

      if (res.ok) {
        setApiResult(res.data)
        toast.success(`Dispatched ${res.data.sentCount} reminders via WhatsApp API`)
      } else {
        toast.error("Failed bulk sending", { description: res.error })
      }
    })
  }

  const handleClose = () => {
    setOpen(false)
    setStep("SELECT")
    setQueueIndex(0)
    setApiResult(null)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : handleClose())}>
      <DialogTrigger render={trigger ? (
        trigger as React.ReactElement
      ) : (
        <Button size="sm" className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs">
          <Send className="size-4" />
          <span>Send Reminders to All Pending</span>
        </Button>
      )} />

      <DialogContent className="sm:max-w-[620px] max-h-[85vh] flex flex-col p-0 overflow-hidden">
        {/* Step 1: Recipient Selection & Message Previews */}
        {step === "SELECT" && (
          <>
            <DialogHeader className="p-5 pb-3 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-base font-bold flex items-center gap-2">
                    <Send className="size-4 text-emerald-600" />
                    <span>Payment Reminder Broadcast</span>
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Select customers with pending balances to receive billing reminders for {monthKey}.
                  </DialogDescription>
                </div>
                <Badge variant="outline" className="text-xs font-semibold">
                  Cooldown: {cooldownDays}d
                </Badge>
              </div>

              {/* Selection Summary Bar */}
              <div className="flex items-center justify-between pt-2 text-xs">
                <span className="font-medium text-foreground">
                  <strong>{selectedRecipients.length}</strong> of {recipients.length} selected • Total Due:{" "}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {formatINR(totalSelectedPending)}
                  </strong>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={toggleSelectAll}
                  className="h-7 text-xs px-2"
                >
                  {selectedIds.size === recipients.filter((r) => r.eligible).length
                    ? "Deselect All"
                    : "Select All Eligible"}
                </Button>
              </div>
            </DialogHeader>

            {/* Recipient List with Previews */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2.5 max-h-[380px]">
              {recipients.length > 0 ? (
                recipients.map((r) => {
                  const isSelected = selectedIds.has(r.customerId)
                  const isExpanded = expandedPreviewId === r.customerId

                  return (
                    <div
                      key={r.customerId}
                      className={`rounded-lg border p-3 text-xs transition-colors ${
                        !r.eligible
                          ? "bg-muted/30 opacity-60 border-border/60"
                          : isSelected
                          ? "bg-emerald-50/40 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800"
                          : "bg-card border-border"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <Checkbox
                          checked={isSelected}
                          disabled={!r.eligible}
                          onCheckedChange={() => toggleSelect(r.customerId)}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground text-xs truncate">
                              {r.name}
                            </span>
                            <span className="font-bold font-mono text-rose-600 dark:text-rose-400">
                              {formatINR(r.pendingPaise)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                            <span className="font-mono">{r.phone}</span>
                            {r.area && <span>• {r.area}</span>}
                            <span>•</span>
                            <span className="uppercase text-[10px] bg-muted px-1 rounded font-semibold">
                              {r.language}
                            </span>
                            {!r.eligible && (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                ({r.ineligibleReason})
                              </span>
                            )}
                          </div>

                          {/* Message Toggle */}
                          <div className="mt-2 pt-1 border-t flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPreviewId(isExpanded ? null : r.customerId)
                              }
                              className="text-[11px] text-primary hover:underline flex items-center gap-1 font-medium"
                            >
                              <MessageSquare className="size-3" />
                              <span>{isExpanded ? "Hide Message Preview" : "Preview Message"}</span>
                            </button>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {r.daysOverdue} days overdue
                            </span>
                          </div>

                          {/* Expanded Rendered Message */}
                          {isExpanded && (
                            <div className="mt-2 p-2.5 rounded bg-muted/60 border text-[11px] font-sans whitespace-pre-line text-foreground/90">
                              {r.renderedMessage}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="py-8 text-center text-muted-foreground text-xs">
                  No customers with pending dues found.
                </div>
              )}
            </div>

            <DialogFooter className="p-4 border-t bg-muted/20 flex flex-col sm:flex-row gap-2 justify-between">
              <DialogClose render={
                <Button variant="outline" size="sm" className="text-xs">
                  Cancel
                </Button>
              } />

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={selectedRecipients.length === 0 || isApiPending}
                  onClick={handleSendViaApi}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Zap className="size-3.5 text-blue-600" />
                  <span>Send via API ({selectedRecipients.length})</span>
                </Button>

                {/* Zero-Cost wa.me Queue */}
                <Button
                  type="button"
                  size="sm"
                  disabled={selectedRecipients.length === 0}
                  onClick={handleStartQueue}
                  className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  <Send className="size-3.5" />
                  <span>WhatsApp Queue ({selectedRecipients.length})</span>
                </Button>
              </div>
            </DialogFooter>
          </>
        )}

        {/* Step 2: WhatsApp Sequential Queue (wa.me) */}
        {step === "QUEUE" && currentQueueItem && (
          <>
            <DialogHeader className="p-5 pb-3 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-base font-bold flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <Send className="size-4" />
                    <span>WhatsApp Send Queue</span>
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Customer {queueIndex + 1} of {selectedRecipients.length}
                  </DialogDescription>
                </div>
                <Badge variant="outline" className="text-xs font-mono font-semibold">
                  {queueIndex + 1} / {selectedRecipients.length}
                </Badge>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-muted rounded-full h-2 mt-3 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 transition-all duration-300"
                  style={{
                    width: `${((queueIndex + 1) / selectedRecipients.length) * 100}%`,
                  }}
                />
              </div>
            </DialogHeader>

            <div className="p-5 space-y-4">
              {/* Recipient Details Card */}
              <div className="rounded-xl border bg-muted/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-bold text-foreground flex items-center gap-2">
                      <User className="size-4 text-primary" />
                      <span>{currentQueueItem.name}</span>
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {currentQueueItem.phone} {currentQueueItem.area ? `• ${currentQueueItem.area}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-muted-foreground block">Pending Due</span>
                    <span className="text-lg font-bold text-rose-600 dark:text-rose-400 font-mono">
                      {formatINR(currentQueueItem.pendingPaise)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Message to be Sent */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="size-3.5 text-primary" />
                  <span>Prefilled WhatsApp Message ({currentQueueItem.language.toUpperCase()})</span>
                </span>
                <div className="p-3.5 rounded-lg border bg-background text-xs font-sans whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto">
                  {currentQueueItem.renderedMessage}
                </div>
              </div>
            </div>

            <DialogFooter className="p-4 border-t bg-muted/20 flex flex-col sm:flex-row gap-2 justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep("SELECT")}
                className="text-xs"
              >
                Back to List
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNextInQueue}
                  className="text-xs"
                >
                  Skip Customer
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    handleOpenCurrentWhatsApp()
                    handleNextInQueue()
                  }}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs"
                >
                  <ExternalLink className="size-3.5" />
                  <span>Open WhatsApp & Next</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </DialogFooter>
          </>
        )}

        {/* Step 3: API Progress View (if Cloud API used) */}
        {step === "API_PROGRESS" && (
          <div className="p-8 text-center space-y-4">
            {isApiPending ? (
              <>
                <Loader2 className="size-10 text-emerald-600 animate-spin mx-auto" />
                <h4 className="text-base font-bold text-foreground">
                  Sending {selectedRecipients.length} WhatsApp Messages...
                </h4>
                <p className="text-xs text-muted-foreground">
                  Rate limiting applied (200ms pause per recipient). Please keep this window open.
                </p>
              </>
            ) : apiResult ? (
              <>
                <CheckCircle2 className="size-10 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-foreground">Broadcast Completed</h4>
                <div className="flex justify-center gap-6 text-xs font-medium">
                  <span className="text-emerald-600">✓ {apiResult.sentCount} Delivered</span>
                  {apiResult.failedCount > 0 && (
                    <span className="text-rose-600">✗ {apiResult.failedCount} Failed</span>
                  )}
                </div>
                <Button size="sm" onClick={handleClose} className="mt-4">
                  Done
                </Button>
              </>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
