import { z } from "zod"
import { dateStringSchema, quantitySchema, moneyPaiseSchema } from "./common"

export const orderItemInputSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: quantitySchema.min(0.001, "Quantity must be greater than zero"),
  rateAtTime: moneyPaiseSchema, // in paise
  amount: moneyPaiseSchema, // in paise
})

export const createOrderSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  date: dateStringSchema,
  items: z
    .array(orderItemInputSchema)
    .min(1, "At least one product item is required in the order"),
})

export const updateOrderSchema = z.object({
  id: z.string().uuid("Invalid order ID"),
  items: z
    .array(orderItemInputSchema)
    .min(1, "At least one product item is required in the order"),
})

export const customerDayOrderItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z
    .number({ message: "Quantity must be a number" })
    .min(0, "Quantity cannot be negative")
    .max(500, "Quantity cannot exceed 500"),
})

export const customerDayOrderSchema = z.object({
  customerId: z.string().uuid("Invalid customer ID"),
  items: z.array(customerDayOrderItemSchema),
})

export const saveDayOrdersSchema = z.object({
  date: dateStringSchema,
  entries: z.array(customerDayOrderSchema),
})

export type OrderItemInput = z.infer<typeof orderItemInputSchema>
export type CreateOrderInput = z.infer<typeof createOrderSchema>
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>
export type CustomerDayOrderItem = z.infer<typeof customerDayOrderItemSchema>
export type CustomerDayOrder = z.infer<typeof customerDayOrderSchema>
export type SaveDayOrdersInput = z.infer<typeof saveDayOrdersSchema>
