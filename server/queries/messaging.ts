import { db } from "@/db"
import {
  messageTemplates,
  reminderLogs,
  settings,
} from "@/db/schema"
import { eq, desc } from "drizzle-orm"
import { DEFAULT_TEMPLATES, renderReminderTemplate, createTemplateValues, isCustomerEligibleForReminder } from "@/lib/reminder"
import { getPendingDuesData } from "./dues"

export interface MessageTemplateRow {
  language: "en" | "hi" | "mr"
  body: string
  isCustom: boolean
}

/**
 * Fetches message templates for en, hi, mr, falling back to defaults if not customized.
 */
export async function getMessageTemplates(): Promise<Record<"en" | "hi" | "mr", MessageTemplateRow>> {
  const result: Record<"en" | "hi" | "mr", MessageTemplateRow> = {
    en: { language: "en", body: DEFAULT_TEMPLATES.en, isCustom: false },
    hi: { language: "hi", body: DEFAULT_TEMPLATES.hi, isCustom: false },
    mr: { language: "mr", body: DEFAULT_TEMPLATES.mr, isCustom: false },
  }

  try {
    const rows = await db.select().from(messageTemplates)
    for (const r of rows) {
      if (r.language === "en" || r.language === "hi" || r.language === "mr") {
        result[r.language] = {
          language: r.language,
          body: r.body,
          isCustom: true,
        }
      }
    }
    return result
  } catch (err) {
    console.warn("[getMessageTemplates] DB error, using defaults:", err)
    return result
  }
}

export interface ReminderRecipientCandidate {
  customerId: string
  name: string
  phone: string
  area: string | null
  language: "en" | "hi" | "mr"
  pendingPaise: number
  billedPaise: number
  paidPaise: number
  daysOverdue: number
  lastReminderSentAt: string | null
  eligible: boolean
  ineligibleReason?: string
  renderedMessage: string
}

export interface PendingRemindersPreviewPayload {
  monthKey: string
  cooldownDays: number
  dairyName: string
  upiId: string | null
  recipients: ReminderRecipientCandidate[]
  eligibleCount: number
  totalPendingEligible: number // paise
}

/**
 * Prepares preview of recipients for bulk or individual reminders.
 */
export async function getPendingRemindersPreview(): Promise<PendingRemindersPreviewPayload> {
  const duesData = await getPendingDuesData()
  const templates = await getMessageTemplates()

  let dairyName = "DairyBook"
  let upiId: string | null = null
  let cooldownDays = 3

  try {
    const sRes = await db.select().from(settings).limit(1)
    if (sRes.length > 0) {
      dairyName = sRes[0].dairyName || dairyName
      upiId = sRes[0].upiId || null
      cooldownDays = sRes[0].reminderCooldownDays ?? 3
    }
  } catch (err) {
    console.warn("[getPendingRemindersPreview] Failed to fetch settings:", err)
  }

  const now = new Date()
  const recipients: ReminderRecipientCandidate[] = []
  let totalPendingEligible = 0
  let eligibleCount = 0

  for (const due of duesData.dues) {
    // Pick template by customer language
    const lang = due.language || "en"
    const templateText = templates[lang]?.body || DEFAULT_TEMPLATES[lang] || DEFAULT_TEMPLATES.en

    // Render message
    const values = createTemplateValues({
      customerName: due.name,
      pendingPaise: due.pendingBalance,
      billedPaise: due.totalBilled,
      paidPaise: due.totalPaid,
      monthKey: duesData.monthKey,
      dairyName,
      upiId,
    })

    const renderedMessage = renderReminderTemplate(templateText, values)

    // Check eligibility with safety rules
    const eligibility = isCustomerEligibleForReminder(
      {
        customerId: due.customerId,
        pendingBalance: due.pendingBalance,
        phone: due.phone,
        lastReminderSentAt: due.lastReminderSentAt,
      },
      cooldownDays,
      now
    )

    if (eligibility.eligible) {
      eligibleCount++
      totalPendingEligible += due.pendingBalance
    }

    recipients.push({
      customerId: due.customerId,
      name: due.name,
      phone: due.phone,
      area: due.area,
      language: due.language,
      pendingPaise: due.pendingBalance,
      billedPaise: due.totalBilled,
      paidPaise: due.totalPaid,
      daysOverdue: due.daysOverdue,
      lastReminderSentAt: due.lastReminderSentAt,
      eligible: eligibility.eligible,
      ineligibleReason: eligibility.reason,
      renderedMessage,
    })
  }

  return {
    monthKey: duesData.monthKey,
    cooldownDays,
    dairyName,
    upiId,
    recipients,
    eligibleCount,
    totalPendingEligible,
  }
}

/**
 * Fetches reminder logs history for a customer.
 */
export async function getCustomerReminderHistory(customerId: string) {
  try {
    return await db
      .select()
      .from(reminderLogs)
      .where(eq(reminderLogs.customerId, customerId))
      .orderBy(desc(reminderLogs.sentAt))
      .limit(30)
  } catch (err) {
    console.error(`[getCustomerReminderHistory] Error for ${customerId}:`, err)
    return []
  }
}

/**
 * Fetches dairy settings.
 */
export async function getDairySettings() {
  try {
    const rows = await db.select().from(settings).limit(1)
    if (rows.length > 0) {
      return rows[0]
    }
    return {
      dairyName: "DairyBook",
      upiId: null,
      phone: null,
      address: null,
      reminderCooldownDays: 3,
      highRiskAmountPaise: 1000000,
      highRiskDaysOverdue: 30,
      defaultLanguage: "en" as const,
    }
  } catch {
    return {
      dairyName: "DairyBook",
      upiId: null,
      phone: null,
      address: null,
      reminderCooldownDays: 3,
      highRiskAmountPaise: 1000000,
      highRiskDaysOverdue: 30,
      defaultLanguage: "en" as const,
    }
  }
}
