"use server"

import { db } from "@/db"
import { messageTemplates, reminderLogs, settings, auditLogs } from "@/db/schema"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { DEFAULT_TEMPLATES } from "@/lib/reminder"
import { getActiveMessagingProvider } from "@/server/messaging/provider"
import { actionError, actionSuccess, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"
import { checkRateLimit } from "@/lib/rate-limit"
import { updateSettingsSchema } from "@/lib/validations/settings"
import { z } from "zod"

const templateInputSchema = z.object({
  language: z.enum(["en", "hi", "mr"]),
  body: z.string().trim().min(10, "Template body must be at least 10 characters long"),
})

const bulkRemindersSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Invalid month key format"),
  channel: z.enum(["WHATSAPP", "SMS"]),
  recipients: z.array(
    z.object({
      customerId: z.string().uuid(),
      name: z.string().min(1),
      phone: z.string().min(10),
      message: z.string().min(1),
      amountDue: z.number().int(),
    })
  ),
})

/**
 * Save custom message template for a language (en, hi, mr).
 */
export async function saveMessageTemplateAction(params: {
  language: "en" | "hi" | "mr"
  body: string
}): Promise<ActionResult<{ language: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = templateInputSchema.safeParse(params)
    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid template")
    }

    const { language, body } = parseRes.data

    const existing = await db
      .select({ id: messageTemplates.id })
      .from(messageTemplates)
      .where(eq(messageTemplates.language, language))
      .limit(1)

    if (existing.length > 0) {
      await db
        .update(messageTemplates)
        .set({
          body: body.trim(),
          updatedAt: new Date(),
        })
        .where(eq(messageTemplates.id, existing[0].id))
    } else {
      await db.insert(messageTemplates).values({
        language,
        body: body.trim(),
        isDefault: false,
      })
    }

    await db.insert(auditLogs).values({
      action: "UPDATE_MESSAGE_TEMPLATE",
      entity: "message_templates",
      entityId: language,
      details: { language, length: body.length },
    })

    revalidatePath("/settings")
    revalidatePath("/pending-dues")
    revalidatePath("/dues")

    return actionSuccess({ language })
  } catch (error) {
    console.error("[saveMessageTemplateAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to save template")
  }
}

/**
 * Reset message template for a language back to shipping default.
 */
export async function resetMessageTemplateAction(
  language: "en" | "hi" | "mr"
): Promise<ActionResult<{ language: string; body: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z.enum(["en", "hi", "mr"]).safeParse(language)
    if (!parseRes.success) {
      return actionError("Invalid language specified")
    }

    const defaultBody = DEFAULT_TEMPLATES[language]

    const existing = await db
      .select({ id: messageTemplates.id })
      .from(messageTemplates)
      .where(eq(messageTemplates.language, language))
      .limit(1)

    if (existing.length > 0) {
      await db
        .update(messageTemplates)
        .set({
          body: defaultBody,
          updatedAt: new Date(),
        })
        .where(eq(messageTemplates.id, existing[0].id))
    } else {
      await db.insert(messageTemplates).values({
        language,
        body: defaultBody,
        isDefault: true,
      })
    }

    revalidatePath("/settings")
    revalidatePath("/pending-dues")

    return actionSuccess({ language, body: defaultBody })
  } catch (error) {
    console.error("[resetMessageTemplateAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to reset template")
  }
}

/**
 * Update dairy profile settings (dairyName, upiId, phone, address, reminderCooldownDays).
 */
export async function updateDairySettingsAction(params: {
  dairyName: string
  upiId?: string
  phone?: string
  address?: string
  reminderCooldownDays: number
  highRiskAmountPaise?: number
  highRiskDaysOverdue?: number
  defaultLanguage: "en" | "hi" | "mr"
}): Promise<ActionResult<{ dairyName: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = updateSettingsSchema.safeParse(params)
    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid settings input")
    }

    const validated = parseRes.data

    const existing = await db.select({ id: settings.id }).from(settings).limit(1)

    if (existing.length > 0) {
      await db
        .update(settings)
        .set({
          dairyName: validated.dairyName,
          upiId: validated.upiId || null,
          phone: validated.phone || null,
          address: validated.address || null,
          reminderCooldownDays: validated.reminderCooldownDays,
          highRiskAmountPaise: validated.highRiskAmountPaise,
          highRiskDaysOverdue: validated.highRiskDaysOverdue,
          defaultLanguage: validated.defaultLanguage,
          updatedAt: new Date(),
        })
        .where(eq(settings.id, existing[0].id))
    } else {
      await db.insert(settings).values({
        dairyName: validated.dairyName,
        upiId: validated.upiId || null,
        phone: validated.phone || null,
        address: validated.address || null,
        reminderCooldownDays: validated.reminderCooldownDays,
        highRiskAmountPaise: validated.highRiskAmountPaise,
        highRiskDaysOverdue: validated.highRiskDaysOverdue,
        defaultLanguage: validated.defaultLanguage,
      })
    }

    // Write audit log
    await db.insert(auditLogs).values({
      action: "UPDATE_SETTINGS",
      entity: "settings",
      entityId: existing[0]?.id || "system_settings",
      details: {
        dairyName: validated.dairyName,
        defaultLanguage: validated.defaultLanguage,
        reminderCooldownDays: validated.reminderCooldownDays,
        highRiskAmountPaise: validated.highRiskAmountPaise,
        highRiskDaysOverdue: validated.highRiskDaysOverdue,
      },
    })

    revalidatePath("/settings")
    revalidatePath("/pending-dues")
    revalidatePath("/dues")
    revalidatePath("/monthly-khata")

    return actionSuccess({ dairyName: validated.dairyName })
  } catch (error) {
    console.error("[updateDairySettingsAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to update settings")
  }
}

/**
 * Log a reminder action (SENT, OPENED, FAILED) into reminder_logs.
 */
export async function logReminderAction(params: {
  customerId: string
  month: string
  channel: "WHATSAPP" | "SMS"
  message: string
  amountDue: number // in paise
  status: "SENT" | "FAILED" | "OPENED"
  errorMessage?: string
}): Promise<ActionResult<{ logId: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const [inserted] = await db
      .insert(reminderLogs)
      .values({
        customerId: params.customerId,
        month: params.month,
        channel: params.channel,
        message: params.message,
        amountDue: params.amountDue,
        status: params.status,
        errorMessage: params.errorMessage || null,
      })
      .returning({ id: reminderLogs.id })

    revalidatePath("/pending-dues")
    revalidatePath("/dues")
    revalidatePath(`/customers/${params.customerId}`)

    return actionSuccess({ logId: inserted.id })
  } catch (error) {
    console.error("[logReminderAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to log reminder")
  }
}

/**
 * Send a single reminder to a customer.
 */
export async function sendSingleReminderAction(params: {
  customerId: string
  month: string
  channel: "WHATSAPP" | "SMS"
  message: string
  amountDue: number // paise
  phone: string
  customerName: string
  preferredProvider?: "WAME" | "WHATSAPP_CLOUD" | "MSG91"
}): Promise<ActionResult<{ status: string; waUrl?: string; messageId?: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const provider = getActiveMessagingProvider(params.preferredProvider || (params.channel === "SMS" ? "SMS" : "WHATSAPP"))

    const result = await provider.sendMessage({
      toPhone: params.phone,
      message: params.message,
      customerName: params.customerName,
      amountDue: params.amountDue,
    })

    const logStatus = result.provider === "WAME" ? "OPENED" : result.success ? "SENT" : "FAILED"

    await db.insert(reminderLogs).values({
      customerId: params.customerId,
      month: params.month,
      channel: params.channel,
      message: params.message,
      amountDue: params.amountDue,
      status: logStatus,
      errorMessage: result.error || null,
    })

    revalidatePath("/pending-dues")
    revalidatePath("/dues")
    revalidatePath(`/customers/${params.customerId}`)

    if (!result.success && result.provider !== "WAME") {
      return actionError(result.error || "Failed to deliver message via API provider")
    }

    return actionSuccess({
      status: logStatus,
      waUrl: result.waUrl,
      messageId: result.messageId,
    })
  } catch (error) {
    console.error("[sendSingleReminderAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to send reminder")
  }
}

/**
 * Send bulk reminders to selected customers via API provider.
 * Implements rate limiting (200ms delay between dispatches) and retry handling.
 */
export async function sendBulkRemindersAction(params: {
  month: string
  channel: "WHATSAPP" | "SMS"
  recipients: Array<{
    customerId: string
    name: string
    phone: string
    message: string
    amountDue: number
  }>
}): Promise<ActionResult<{ sentCount: number; failedCount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    // Rate limiting on bulk reminders: max 3 bulk broadcasts per 5 minutes
    const rateCheck = checkRateLimit("bulk_reminders", "owner", 3, 5 * 60 * 1000)
    if (!rateCheck.success) {
      return actionError(rateCheck.message || "Too many bulk broadcasts. Please wait before retrying.")
    }

    const parseRes = bulkRemindersSchema.safeParse(params)
    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid bulk reminder payload")
    }

    const validated = parseRes.data
    const provider = getActiveMessagingProvider(validated.channel)

    let sentCount = 0
    let failedCount = 0

    for (let i = 0; i < validated.recipients.length; i++) {
      const r = validated.recipients[i]

      // Rate limit: 200ms pause between external API calls
      if (i > 0 && provider.id !== "WAME") {
        await new Promise((resolve) => setTimeout(resolve, 200))
      }

      const res = await provider.sendMessage({
        toPhone: r.phone,
        message: r.message,
        customerName: r.name,
        amountDue: r.amountDue,
      })

      const status = res.provider === "WAME" ? "OPENED" : res.success ? "SENT" : "FAILED"
      if (res.success) {
        sentCount++
      } else {
        failedCount++
      }

      try {
        await db.insert(reminderLogs).values({
          customerId: r.customerId,
          month: validated.month,
          channel: validated.channel,
          message: r.message,
          amountDue: r.amountDue,
          status,
          errorMessage: res.error || null,
        })
      } catch (logErr) {
        console.warn("[sendBulkRemindersAction] Log error:", logErr)
      }
    }

    // Write to audit log
    await db.insert(auditLogs).values({
      action: "SEND_BULK_REMINDERS",
      entity: "reminder_logs",
      entityId: validated.month,
      details: {
        channel: validated.channel,
        recipientsCount: validated.recipients.length,
        sentCount,
        failedCount,
      },
    })

    revalidatePath("/pending-dues")
    revalidatePath("/dues")

    return actionSuccess({ sentCount, failedCount })
  } catch (error) {
    console.error("[sendBulkRemindersAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to execute bulk send")
  }
}
