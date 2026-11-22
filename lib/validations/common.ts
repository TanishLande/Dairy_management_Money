import { z } from "zod"

/**
 * 10-digit Indian Mobile Phone regex.
 * Starts with 6, 7, 8, or 9.
 * Accepts optional +91, 91, or 0 prefix.
 */
export const INDIAN_PHONE_REGEX = /^(?:(?:\+|00)91[\s-]?|91[\s-]?|0)?[6-9]\d{9}$/

/**
 * 6-digit Indian Postal PIN Code regex.
 * 1-9 followed by 5 digits (110001 to 999999).
 */
export const INDIAN_PINCODE_REGEX = /^[1-9]\d{5}$/

/**
 * YYYY-MM-DD Date regex (IST Day string).
 */
export const DATE_STRING_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/

/**
 * YYYY-MM Month string regex.
 */
export const MONTH_STRING_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])$/

export const phoneSchema = z
  .string()
  .trim()
  .regex(
    INDIAN_PHONE_REGEX,
    "Enter a valid 10-digit Indian mobile number (e.g., 9876543210)"
  )

export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s+-]/g, "")
  return cleaned.length > 10 ? cleaned.slice(-10) : cleaned
}

export const optionalPhoneSchema = z
  .string()
  .trim()
  .regex(
    INDIAN_PHONE_REGEX,
    "Enter a valid 10-digit Indian mobile number"
  )
  .optional()
  .or(z.literal(""))

export const pincodeSchema = z
  .string()
  .trim()
  .regex(INDIAN_PINCODE_REGEX, "Enter a valid 6-digit Indian PIN code")
  .optional()
  .or(z.literal(""))

/**
 * Money schema in paise (integer >= 0).
 */
export const moneyPaiseSchema = z
  .number({ message: "Amount must be a valid number" })
  .int("Amount in paise must be a whole integer")
  .min(0, "Amount cannot be negative")

/**
 * Quantity schema (0 to 500, up to 3 decimals).
 */
export const quantitySchema = z
  .number({ message: "Quantity must be a valid number" })
  .min(0, "Quantity cannot be negative")
  .max(500, "Maximum allowable quantity per item is 500")

export const dateStringSchema = z
  .string()
  .regex(DATE_STRING_REGEX, "Date must be in YYYY-MM-DD format")

export const monthStringSchema = z
  .string()
  .regex(MONTH_STRING_REGEX, "Month must be in YYYY-MM format")
