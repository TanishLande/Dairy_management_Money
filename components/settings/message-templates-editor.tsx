"use client"

import { useState, useTransition } from "react"
import {
  MessageSquare,
  Sparkles,
  Save,
  RotateCcw,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  TEMPLATE_PLACEHOLDERS,
  renderReminderTemplate,
} from "@/lib/reminder"
import { saveMessageTemplateAction, resetMessageTemplateAction } from "@/server/actions/messaging"
import type { MessageTemplateRow } from "@/server/queries/messaging"

interface MessageTemplatesEditorProps {
  initialTemplates: Record<"en" | "hi" | "mr", MessageTemplateRow>
  dairyName?: string
  upiId?: string | null
}

const SAMPLE_VALUES = {
  customer_name: "Rahul Sharma",
  pending_amount: "₹2,500.00",
  month: "November 2026",
  total_bill: "₹3,500.00",
  paid_amount: "₹1,000.00",
  dairy_name: "DairyBook",
  upi_id: "dairybook@okaxis",
}

export function MessageTemplatesEditor({
  initialTemplates,
  dairyName = "DairyBook",
  upiId,
}: MessageTemplatesEditorProps) {
  const [activeLang, setActiveLang] = useState<"en" | "hi" | "mr">("en")
  const [templates, setTemplates] = useState<Record<"en" | "hi" | "mr", string>>({
    en: initialTemplates.en.body,
    hi: initialTemplates.hi.body,
    mr: initialTemplates.mr.body,
  })

  const [isPending, startTransition] = useTransition()

  const handleInsertPlaceholder = (placeholder: string) => {
    const current = templates[activeLang]
    setTemplates({
      ...templates,
      [activeLang]: `${current} ${placeholder}`,
    })
  }

  const handleSave = () => {
    startTransition(async () => {
      try {
        const body = templates[activeLang]
        const res = await saveMessageTemplateAction({
          language: activeLang,
          body,
        })
        if (res.ok) {
          toast.success(`Saved ${activeLang.toUpperCase()} reminder template`)
        } else {
          toast.error("Failed to save template", { description: res.error })
        }
      } catch (err) {
        toast.error("Error saving template", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  const handleReset = () => {
    startTransition(async () => {
      try {
        const res = await resetMessageTemplateAction(activeLang)
        if (res.ok) {
          setTemplates({
            ...templates,
            [activeLang]: res.data.body,
          })
          toast.success(`Reset ${activeLang.toUpperCase()} template to default`)
        } else {
          toast.error("Failed to reset template", { description: res.error })
        }
      } catch (err) {
        toast.error("Error resetting template", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  // Live sample preview
  const previewValues = {
    ...SAMPLE_VALUES,
    dairy_name: dairyName,
    upi_id: upiId || "yourdairy@upi",
  }
  const livePreview = renderReminderTemplate(templates[activeLang], previewValues)

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <MessageSquare className="size-4 text-primary" />
              <span>Reminder Message Templates</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Customize payment reminder messages sent via WhatsApp and SMS. The customer&apos;s preferred language automatically picks the template.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Language Tabs */}
        <Tabs
          value={activeLang}
          onValueChange={(val) => setActiveLang(val as "en" | "hi" | "mr")}
          className="w-full"
        >
          <TabsList className="grid grid-cols-3 w-full sm:w-80">
            <TabsTrigger value="en" className="text-xs">
              English
            </TabsTrigger>
            <TabsTrigger value="hi" className="text-xs">
              हिंदी (Hindi)
            </TabsTrigger>
            <TabsTrigger value="mr" className="text-xs">
              मराठी (Marathi)
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Placeholders Chip Bar */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-muted-foreground block">
            Click to insert dynamic placeholder:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_PLACEHOLDERS.map((ph) => (
              <Button
                key={ph}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleInsertPlaceholder(ph)}
                className="h-6 text-[11px] font-mono px-2 bg-muted/30 hover:bg-muted"
              >
                + {ph}
              </Button>
            ))}
          </div>
        </div>

        {/* Template Textarea */}
        <div className="space-y-1.5">
          <Textarea
            rows={6}
            value={templates[activeLang]}
            onChange={(e) =>
              setTemplates({ ...templates, [activeLang]: e.target.value })
            }
            placeholder="Type reminder message template..."
            className="text-xs font-sans leading-relaxed resize-none"
          />
        </div>

        {/* Live Sample Preview Box */}
        <div className="rounded-lg border bg-muted/40 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground">
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" />
              <span>Live Sample Preview (with placeholder substitution)</span>
            </span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {activeLang}
            </Badge>
          </div>
          <div className="p-3 rounded bg-background border text-xs font-sans whitespace-pre-line leading-relaxed text-foreground">
            {livePreview}
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-2 border-t flex flex-col sm:flex-row gap-2 justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={isPending}
          className="text-xs gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
          <span>Reset to Shipping Default</span>
        </Button>

        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          disabled={isPending}
          className="text-xs gap-1.5 font-medium shadow-xs"
        >
          {isPending ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="size-3.5" />
              <span>Save {activeLang.toUpperCase()} Template</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
