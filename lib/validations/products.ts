import { z } from "zod"
import { moneyPaiseSchema } from "./common"

export const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(100, "Product name cannot exceed 100 characters"),
  unit: z.enum(["LITRE", "KG", "PIECE", "PACKET"], {
    message: "Select a valid product unit (Litre, Kg, Piece, Packet)",
  }),
  defaultRate: moneyPaiseSchema.min(100, "Rate must be at least ₹1.00 (100 paise)"),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
})

export const updateProductSchema = createProductSchema.partial().extend({
  id: z.string().uuid("Invalid product ID"),
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
