import { z } from "zod"
import { monthStringSchema, moneyPaiseSchema } from "./common"

export const sendReminderSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  month: monthStringSchema,
  channel: z.enum(["WHATSAPP", "SMS"]).default("WHATSAPP"),
  customMessage: z.string().trim().max(1000).optional(),
})

export const broadcastRemindersSchema = z.object({
  month: monthStringSchema,
  channel: z.enum(["WHATSAPP", "SMS"]).default("WHATSAPP"),
  minimumDueAmount: moneyPaiseSchema.default(0), // in paise
})

export const messageTemplateSchema = z.object({
  language: z.enum(["en", "hi", "mr"]),
  body: z
    .string()
    .trim()
    .min(10, "Template body must be at least 10 characters")
    .max(1000, "Template body cannot exceed 1000 characters"),
  isDefault: z.boolean().default(false),
})

export type SendReminderInput = z.infer<typeof sendReminderSchema>
export type BroadcastRemindersInput = z.infer<typeof broadcastRemindersSchema>
export type MessageTemplateInput = z.infer<typeof messageTemplateSchema>
