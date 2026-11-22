import { z } from "zod"
import {
  monthStringSchema,
  dateStringSchema,
  moneyPaiseSchema,
} from "./common"

export const createPaymentSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  khataMonth: monthStringSchema.optional(),
  date: dateStringSchema,
  amount: moneyPaiseSchema.min(100, "Payment must be at least ₹1.00"), // in paise
  mode: z.enum(["CASH", "UPI", "CARD", "BANK", "ADVANCE"], {
    message: "Select a valid payment mode (Cash, UPI, Card, Bank, Advance)",
  }),
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
})

export const closeKhataSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  month: monthStringSchema,
})

export const updateKhataStatusSchema = z.object({
  id: z.string().uuid("Invalid khata ID"),
  status: z.enum(["OPEN", "CLOSED", "SETTLED"]),
})

export const updatePaymentSchema = z.object({
  id: z.string().uuid("Invalid payment ID"),
  amount: moneyPaiseSchema.min(100, "Payment must be at least ₹1.00"),
  mode: z.enum(["CASH", "UPI", "CARD", "BANK", "ADVANCE"]),
  date: dateStringSchema,
  reference: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
})

export const deletePaymentSchema = z.object({
  id: z.string().uuid("Invalid payment ID"),
})

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>
export type DeletePaymentInput = z.infer<typeof deletePaymentSchema>
export type CloseKhataInput = z.infer<typeof closeKhataSchema>
export type UpdateKhataStatusInput = z.infer<typeof updateKhataStatusSchema>
