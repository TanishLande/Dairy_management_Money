import { pgEnum } from "drizzle-orm/pg-core"

export const languageEnum = pgEnum("language", ["en", "hi", "mr"])

export const productUnitEnum = pgEnum("product_unit", [
  "LITRE",
  "KG",
  "PIECE",
  "PACKET",
])

export const khataStatusEnum = pgEnum("khata_status", [
  "OPEN",
  "CLOSED",
  "SETTLED",
])

export const paymentModeEnum = pgEnum("payment_mode", [
  "CASH",
  "UPI",
  "CARD",
  "BANK",
  "ADVANCE",
])

export const reminderChannelEnum = pgEnum("reminder_channel", [
  "WHATSAPP",
  "SMS",
])

export const reminderStatusEnum = pgEnum("reminder_status", [
  "SENT",
  "FAILED",
  "OPENED",
])
