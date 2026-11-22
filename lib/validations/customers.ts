import { z } from "zod"
import {
  phoneSchema,
  optionalPhoneSchema,
  pincodeSchema,
  moneyPaiseSchema,
} from "./common"

export const createCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Customer name must be at least 2 characters")
    .max(100, "Customer name cannot exceed 100 characters"),
  phone: phoneSchema,
  alternatePhone: optionalPhoneSchema,
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  addressLine1: z.string().trim().max(255).optional().or(z.literal("")),
  addressLine2: z.string().trim().max(255).optional().or(z.literal("")),
  area: z.string().trim().max(100).optional().or(z.literal("")),
  city: z.string().trim().max(100).default("Pune"),
  pincode: pincodeSchema,
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  language: z.enum(["en", "hi", "mr"]).default("en"),
  isActive: z.boolean().default(true),
  openingBalance: moneyPaiseSchema.default(0), // in paise
})

export const updateCustomerSchema = createCustomerSchema.partial().extend({
  id: z.string().uuid("Invalid customer ID"),
})

export const setCustomerRateSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  productId: z.string().uuid("Invalid product ID"),
  specialRate: moneyPaiseSchema, // in paise
})

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>
export type SetCustomerRateInput = z.infer<typeof setCustomerRateSchema>
