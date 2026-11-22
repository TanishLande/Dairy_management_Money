import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { getDairySettings, getMessageTemplates } from "@/server/queries/messaging"
import { getMessagingProvidersStatus } from "@/server/messaging/provider"
import { SettingsView } from "@/components/settings/settings-view"

export default async function SettingsPage() {
  const [settings, templates] = await Promise.all([
    getDairySettings(),
    getMessageTemplates(),
  ])

  const providersStatus = getMessagingProvidersStatus()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Notification Preferences"
        description="Dairy business profile, UPI payment ID, reminder cooldown rules & customizable message templates"
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary">
            Settings
          </Badge>
        }
      />

      <SettingsView
        initialSettings={{
          dairyName: settings.dairyName,
          upiId: settings.upiId,
          phone: settings.phone,
          address: settings.address,
          reminderCooldownDays: settings.reminderCooldownDays,
          highRiskAmountPaise: settings.highRiskAmountPaise ?? 1000000,
          highRiskDaysOverdue: settings.highRiskDaysOverdue ?? 30,
          defaultLanguage: settings.defaultLanguage,
        }}
        initialTemplates={templates}
        providersStatus={providersStatus}
      />
    </div>
  )
}
