import { z } from "zod"
import { optionalPhoneSchema } from "./common"

export const updateSettingsSchema = z.object({
  dairyName: z
    .string()
    .trim()
    .min(2, "Dairy name must be at least 2 characters")
    .max(100, "Dairy name cannot exceed 100 characters"),
  upiId: z
    .string()
    .trim()
    .regex(/^[\w.-]+@[\w.-]+$/, "Enter a valid UPI ID (e.g. dairyowner@okaxis)")
    .optional()
    .or(z.literal("")),
  phone: optionalPhoneSchema,
  address: z.string().trim().max(300).optional().or(z.literal("")),
  reminderCooldownDays: z
    .number()
    .int()
    .min(1, "Cooldown must be at least 1 day")
    .max(30, "Cooldown cannot exceed 30 days")
    .default(3),
  highRiskAmountPaise: z
    .number()
    .int()
    .min(1000, "High-risk threshold must be at least ₹10")
    .default(1000000),
  highRiskDaysOverdue: z
    .number()
    .int()
    .min(1, "Overdue days must be at least 1")
    .max(365, "Overdue days cannot exceed 365")
    .default(30),
  defaultLanguage: z.enum(["en", "hi", "mr"]).default("en"),
})

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>
