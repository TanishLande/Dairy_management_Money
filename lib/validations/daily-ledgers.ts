import { z } from "zod"
import { dateStringSchema, moneyPaiseSchema } from "./common"

export const saveDailyLedgerSchema = z.object({
  date: dateStringSchema,
  stockPurchased: moneyPaiseSchema.default(0), // cost in paise
  cashReceived: moneyPaiseSchema.default(0),
  upiReceived: moneyPaiseSchema.default(0),
  cardReceived: moneyPaiseSchema.default(0),
  otherExpenses: moneyPaiseSchema.default(0),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
})

export type SaveDailyLedgerInput = z.infer<typeof saveDailyLedgerSchema>
