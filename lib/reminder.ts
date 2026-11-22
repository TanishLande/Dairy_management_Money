import { z } from "zod"
import { formatINR } from "./money"
import { normalizePhone, INDIAN_PHONE_REGEX } from "./validations/common"

export interface ReminderTemplateValues {
  customer_name: string
  pending_amount: string // e.g. "₹2,500.00"
  month: string // e.g. "November 2026"
  total_bill: string // e.g. "₹3,500.00"
  paid_amount: string // e.g. "₹1,000.00"
  dairy_name: string // e.g. "Gokul Dairy"
  upi_id?: string // e.g. "gokuldairy@okaxis"
}

export const TEMPLATE_PLACEHOLDERS = [
  "{customer_name}",
  "{pending_amount}",
  "{month}",
  "{total_bill}",
  "{paid_amount}",
  "{dairy_name}",
  "{upi_id}",
] as const

export type TemplatePlaceholder = (typeof TEMPLATE_PLACEHOLDERS)[number]

export const DEFAULT_TEMPLATES: Record<"en" | "hi" | "mr", string> = {
  en: `Dear {customer_name},

Greetings from {dairy_name}. Here is your milk bill summary for {month}:
• Total Billed: {total_bill}
• Payments Received: {paid_amount}
• Pending Due: {pending_amount}

Kindly clear the balance via UPI to {upi_id} or cash at counter. Thank you!`,

  hi: `नमस्ते {customer_name} जी,

{dairy_name} से आपका {month} का दूध बिल विवरण:
• कुल बिल: {total_bill}
• जमा राशि: {paid_amount}
• कुल बकाया राशि: {pending_amount}

कृपया UPI ID {upi_id} या नकद द्वारा भुगतान करें। धन्यवाद!`,

  mr: `नमस्कार {customer_name} जी,

{dairy_name} कडून आपले {month} चे दुधाचे बिल तपशील:
• एकूण बिल: {total_bill}
• जमा रक्कम: {paid_amount}
• एकूण येणे बाकी: {pending_amount}

कृपया UPI आयडी {upi_id} किंवा रोख स्वरूपात बिल जमा करावे. धन्यवाद!`,
}

/**
 * Normalizes an Indian phone number to E.164 format (+91XXXXXXXXXX).
 */
export function normalizePhoneE164(phone: string): string {
  const digits = normalizePhone(phone)
  return `+91${digits}`
}

/**
 * Zod schema that validates and normalizes phone numbers to E.164 format.
 */
export const e164PhoneSchema = z
  .string()
  .trim()
  .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number")
  .transform(normalizePhoneE164)

/**
 * Renders a message template by substituting all supported placeholders.
 */
export function renderReminderTemplate(
  template: string,
  values: ReminderTemplateValues
): string {
  let rendered = template

  // Support both standard and alias placeholders, and prevent duplicate ₹ symbols
  rendered = rendered.replace(/₹?\{amount_due\}/g, values.pending_amount)
  rendered = rendered.replace(/₹?\{pending_amount\}/g, values.pending_amount)
  rendered = rendered.replace(/₹?\{total_bill\}/g, values.total_bill)
  rendered = rendered.replace(/₹?\{paid_amount\}/g, values.paid_amount)
  rendered = rendered.replace(/\{customer_name\}/g, values.customer_name)
  rendered = rendered.replace(/\{month\}/g, values.month)
  rendered = rendered.replace(/\{dairy_name\}/g, values.dairy_name)
  rendered = rendered.replace(/\{upi_id\}/g, values.upi_id || "")

  return rendered.trim()
}

export interface ReminderEligibilityCandidate {
  customerId: string
  pendingBalance: number // in paise
  phone: string
  lastReminderSentAt?: string | Date | null
}

export interface ReminderEligibilityResult {
  eligible: boolean
  reason?: string
}

/**
 * Evaluates whether a customer is eligible to receive a payment reminder.
 * Safety rules:
 * 1. Must have a positive pending balance (> 0).
 * 2. Must have a valid phone number.
 * 3. Cannot be reminded within the cooldown period (default: 3 days).
 */
export function isCustomerEligibleForReminder(
  candidate: ReminderEligibilityCandidate,
  cooldownDays: number = 3,
  now: Date = new Date()
): ReminderEligibilityResult {
  if (candidate.pendingBalance <= 0) {
    return {
      eligible: false,
      reason: candidate.pendingBalance === 0 ? "Account balance is zero" : "Customer has advance credit",
    }
  }

  const phone = candidate.phone ? candidate.phone.trim() : ""
  if (!phone || !INDIAN_PHONE_REGEX.test(phone)) {
    return {
      eligible: false,
      reason: "Invalid or missing phone number",
    }
  }

  if (candidate.lastReminderSentAt) {
    const lastSent = typeof candidate.lastReminderSentAt === "string"
      ? new Date(candidate.lastReminderSentAt)
      : candidate.lastReminderSentAt

    if (!isNaN(lastSent.getTime())) {
      const diffMs = now.getTime() - lastSent.getTime()
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

      if (diffDays < cooldownDays) {
        return {
          eligible: false,
          reason: `Reminded ${diffDays === 0 ? "today" : `${diffDays}d ago`} (cooldown: ${cooldownDays}d)`,
        }
      }
    }
  }

  return { eligible: true }
}

/**
 * Prepares template substitution values from raw domain data.
 */
export function createTemplateValues(params: {
  customerName: string
  pendingPaise: number
  billedPaise: number
  paidPaise: number
  monthKey: string
  dairyName: string
  upiId?: string | null
}): ReminderTemplateValues {
  const [yearStr, monthStr] = params.monthKey.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(monthStr, 10) - 1] || params.monthKey
  const monthFormatted = `${monthName} ${yearStr}`

  return {
    customer_name: params.customerName,
    pending_amount: formatINR(params.pendingPaise),
    month: monthFormatted,
    total_bill: formatINR(params.billedPaise),
    paid_amount: formatINR(params.paidPaise),
    dairy_name: params.dairyName || "DairyBook",
    upi_id: params.upiId || "",
  }
}
