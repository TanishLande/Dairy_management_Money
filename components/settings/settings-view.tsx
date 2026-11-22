"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  Building2,
  Phone,
  QrCode,
  MapPin,
  Clock,
  Globe,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Share2,
  ShieldCheck,
  ArrowRight,
  AlertTriangle,
  Archive,
  Download,
  FileCode,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { updateDairySettingsAction } from "@/server/actions/messaging"
import { LanguageSwitcher } from "@/components/language-switcher"
import { MessageTemplatesEditor } from "./message-templates-editor"
import type { MessageTemplateRow } from "@/server/queries/messaging"

interface SettingsViewProps {
  initialSettings: {
    dairyName: string
    upiId: string | null
    phone: string | null
    address: string | null
    reminderCooldownDays: number
    highRiskAmountPaise?: number
    highRiskDaysOverdue?: number
    defaultLanguage: "en" | "hi" | "mr"
  }
  initialTemplates: Record<"en" | "hi" | "mr", MessageTemplateRow>
  providersStatus: Array<{
    id: string
    name: string
    channel: string
    isConfigured: boolean
    description: string
  }>
}

export function SettingsView({
  initialSettings,
  initialTemplates,
  providersStatus,
}: SettingsViewProps) {
  const [isPending, startTransition] = useTransition()

  const [dairyName, setDairyName] = useState(initialSettings.dairyName)
  const [upiId, setUpiId] = useState(initialSettings.upiId || "")
  const [phone, setPhone] = useState(initialSettings.phone || "")
  const [address, setAddress] = useState(initialSettings.address || "")
  const [cooldownDays, setCooldownDays] = useState(initialSettings.reminderCooldownDays.toString())
  const [highRiskRupees, setHighRiskRupees] = useState(
    ((initialSettings.highRiskAmountPaise ?? 1000000) / 100).toString()
  )
  const [highRiskDays, setHighRiskDays] = useState(
    (initialSettings.highRiskDaysOverdue ?? 30).toString()
  )
  const [defaultLanguage, setDefaultLanguage] = useState<"en" | "hi" | "mr">(initialSettings.defaultLanguage)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    startTransition(async () => {
      try {
        const days = parseInt(cooldownDays, 10) || 3
        const hrPaise = Math.round((parseFloat(highRiskRupees) || 10000) * 100)
        const hrDays = parseInt(highRiskDays, 10) || 30

        const res = await updateDairySettingsAction({
          dairyName,
          upiId: upiId || undefined,
          phone: phone || undefined,
          address: address || undefined,
          reminderCooldownDays: days,
          highRiskAmountPaise: hrPaise,
          highRiskDaysOverdue: hrDays,
          defaultLanguage,
        })

        if (res.ok) {
          toast.success("Dairy profile & reminder settings updated successfully!")
        } else {
          toast.error("Failed to update settings", { description: res.error })
        }
      } catch (err) {
        toast.error("An error occurred", {
          description: err instanceof Error ? err.message : String(err),
        })
      }
    })
  }

  return (
    <div className="space-y-8">
      {/* Active Interface Language Switcher Card */}
      <Card className="border-border shadow-xs bg-muted/20">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Globe className="size-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                App Language / ॲपची भाषा
              </p>
              <p className="text-[11px] text-muted-foreground">
                Switch entire DairyBook interface between English and मराठी
              </p>
            </div>
          </div>
          <LanguageSwitcher />
        </CardContent>
      </Card>

      {/* 1. Dairy Profile & Cooldown Settings */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            <span>Dairy Profile & Reminder Preferences</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Dairy details shown on customer bills, statements, WhatsApp messages, and PDF receipts.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSaveProfile}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Dairy Name */}
              <div className="space-y-1.5">
                <Label htmlFor="dairyName" className="text-xs font-semibold">
                  Dairy Name <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Building2 className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="dairyName"
                    value={dairyName}
                    onChange={(e) => setDairyName(e.target.value)}
                    required
                    placeholder="e.g. Gokul Dairy"
                    className="pl-8 text-xs h-9"
                  />
                </div>
              </div>

              {/* UPI ID */}
              <div className="space-y-1.5">
                <Label htmlFor="upiId" className="text-xs font-semibold">
                  Dairy UPI ID for Customer Payments
                </Label>
                <div className="relative">
                  <QrCode className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="upiId"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. gokuldairy@okaxis / phonepe"
                    className="pl-8 text-xs h-9 font-mono"
                  />
                </div>
              </div>

              {/* Dairy Mobile */}
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-semibold">
                  Dairy Contact Phone Number
                </Label>
                <div className="relative">
                  <Phone className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9822012345"
                    className="pl-8 text-xs h-9 font-mono"
                  />
                </div>
              </div>

              {/* Reminder Cooldown Days */}
              <div className="space-y-1.5">
                <Label htmlFor="cooldownDays" className="text-xs font-semibold flex items-center justify-between">
                  <span>Reminder Cooldown Period (Days)</span>
                  <span className="text-muted-foreground font-normal">Prevents spamming</span>
                </Label>
                <div className="relative">
                  <Clock className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="cooldownDays"
                    type="number"
                    min="1"
                    max="30"
                    value={cooldownDays}
                    onChange={(e) => setCooldownDays(e.target.value)}
                    className="pl-8 text-xs h-9 font-mono"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Customers reminded within this many days will be skipped by default in bulk broadcasts.
                </p>
              </div>

              {/* Default Language */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Globe className="size-3.5 text-muted-foreground" />
                  <span>Default Customer Language</span>
                </Label>
                <Select
                  value={defaultLanguage}
                  onValueChange={(val) => {
                    if (val) setDefaultLanguage(val as "en" | "hi" | "mr")
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English (Default)</SelectItem>
                    <SelectItem value="hi">हिंदी (Hindi)</SelectItem>
                    <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Applied to new customers registered without explicit language selection.
                </p>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label htmlFor="address" className="text-xs font-semibold">
                Dairy Address / Landmark
              </Label>
              <div className="relative">
                <MapPin className="size-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <Textarea
                  id="address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Shop No. 4, Gokul Chowk, Kothrud, Pune - 411038"
                  className="pl-8 text-xs resize-none"
                />
              </div>
            </div>

            {/* High-Risk Thresholds */}
            <div className="pt-3 border-t">
              <h3 className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1.5">
                <AlertTriangle className="size-3.5 text-rose-600" />
                <span>Pending Dues Risk Thresholds</span>
              </h3>
              <p className="text-[11px] text-muted-foreground mb-3">
                Accounts exceeding both criteria receive a prominent CRITICAL badge in Pending Dues.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="highRiskRupees" className="text-xs font-semibold">
                    High Due Amount Threshold (₹)
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">₹</span>
                    <Input
                      id="highRiskRupees"
                      type="number"
                      min="100"
                      value={highRiskRupees}
                      onChange={(e) => setHighRiskRupees(e.target.value)}
                      className="pl-7 text-xs h-9 font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Default: ₹10,000</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="highRiskDays" className="text-xs font-semibold">
                    Long Overdue Age Threshold (Days)
                  </Label>
                  <div className="relative">
                    <Clock className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="highRiskDays"
                      type="number"
                      min="1"
                      max="365"
                      value={highRiskDays}
                      onChange={(e) => setHighRiskDays(e.target.value)}
                      className="pl-8 text-xs h-9 font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Default: 30 days</p>
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="pt-2 border-t flex justify-end">
            <Button type="submit" disabled={isPending} size="sm" className="gap-1.5 text-xs font-medium shadow-xs">
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving Settings...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>Save Dairy Profile</span>
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* 2. Message Templates Editor */}
      <MessageTemplatesEditor
        initialTemplates={initialTemplates}
        dairyName={dairyName}
        upiId={upiId}
      />

      {/* 3. Messaging Gateways Status */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Share2 className="size-4 text-primary" />
            <span>Messaging Providers & Delivery Channels</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Review your active notification channels. DairyBook works 100% out of the box with zero-cost WhatsApp click-to-chat.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {providersStatus.map((p) => (
            <div
              key={p.id}
              className="flex items-start justify-between p-3.5 rounded-lg border bg-muted/20 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground text-xs">{p.name}</span>
                  {p.isConfigured ? (
                    <Badge variant="outline" className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-[10px] gap-1 px-1.5">
                      <CheckCircle2 className="size-3" /> Active & Configured
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground text-[10px] gap-1 px-1.5">
                      <AlertCircle className="size-3" /> Not Configured (Optional)
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">{p.description}</p>
              </div>

              <span className="text-[10px] font-mono font-semibold uppercase bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                {p.channel}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 4. Full Data Backup & Disaster Recovery */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Archive className="size-4.5 text-primary" />
              <span>Full Data Export & Backup</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Download complete database snapshots for offline archiving, audit compliance, or disaster recovery.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs font-semibold shadow-xs">
              <a href="/api/backup/download?format=zip" download>
                <Download className="size-3.5 text-primary" />
                <span>Download ZIP (All CSVs)</span>
              </a>
            </Button>
            <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs font-semibold shadow-xs">
              <a href="/api/backup/download?format=json" download>
                <FileCode className="size-3.5 text-amber-600" />
                <span>JSON Full Backup</span>
              </a>
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* 5. System Security & Audit Trail */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="size-4.5 text-primary" />
              <span>System Security & Audit Trail</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Review chronological, immutable audit logs for sensitive operations like month closures, payment edits/deletions, customer deactivations, and settings updates.
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline" className="gap-1.5 shrink-0 text-xs font-semibold">
            <Link href="/settings/audit">
              <span>View Audit Logs</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
      </Card>
    </div>
  )
}
