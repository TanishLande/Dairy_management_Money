"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/db"
import { products, auditLogs } from "@/db/schema"
import {
  createProductSchema,
  updateProductSchema,
} from "@/lib/validations"
import { parseMoneyInput } from "@/lib/money"
import { actionSuccess, actionError, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"
import { eq, asc } from "drizzle-orm"
import { z } from "zod"

export async function createProductAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = createProductSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid input"
      return actionError(firstError)
    }

    const input = parseRes.data

    const [created] = await db
      .insert(products)
      .values({
        name: input.name,
        unit: input.unit,
        defaultRate: input.defaultRate, // in paise
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning({ id: products.id })

    await db.insert(auditLogs).values({
      action: "CREATE_PRODUCT",
      entity: "products",
      entityId: created.id,
      details: input,
    })

    revalidatePath("/products")
    return actionSuccess({ id: created.id })
  } catch (error) {
    console.error("[createProductAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to create product"
    )
  }
}

export async function updateProductAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = updateProductSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid input"
      return actionError(firstError)
    }

    const { id, ...data } = parseRes.data

    await db
      .update(products)
      .set({
        ...(data.name && { name: data.name }),
        ...(data.unit && { unit: data.unit }),
        ...(data.defaultRate !== undefined && { defaultRate: data.defaultRate }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))

    await db.insert(auditLogs).values({
      action: "UPDATE_PRODUCT",
      entity: "products",
      entityId: id,
      details: data,
    })

    revalidatePath("/products")
    return actionSuccess({ id })
  } catch (error) {
    console.error("[updateProductAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update product"
    )
  }
}

export async function updateProductRateAction(
  id: string,
  rateInput: number | string
): Promise<ActionResult<{ id: string; defaultRate: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        id: z.string().uuid("Invalid product ID"),
        rateInput: z.union([z.number(), z.string()]),
      })
      .safeParse({ id, rateInput })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid input")
    }

    const rateInPaise = parseMoneyInput(rateInput)
    if (rateInPaise < 100) {
      return actionError("Rate must be at least ₹1.00 (100 paise)")
    }

    // Past orders are completely safe because they store rateAtTime in order_items!
    await db
      .update(products)
      .set({
        defaultRate: rateInPaise,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))

    await db.insert(auditLogs).values({
      action: "UPDATE_PRODUCT_RATE",
      entity: "products",
      entityId: id,
      details: { defaultRate: rateInPaise },
    })

    revalidatePath("/products")
    return actionSuccess({ id, defaultRate: rateInPaise })
  } catch (error) {
    console.error("[updateProductRateAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update product rate"
    )
  }
}

export async function updateProductUnitAction(
  id: string,
  unit: "LITRE" | "KG" | "PIECE" | "PACKET"
): Promise<ActionResult<{ id: string; unit: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        id: z.string().uuid("Invalid product ID"),
        unit: z.enum(["LITRE", "KG", "PIECE", "PACKET"]),
      })
      .safeParse({ id, unit })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid unit input")
    }

    await db
      .update(products)
      .set({
        unit,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))

    revalidatePath("/products")
    return actionSuccess({ id, unit })
  } catch (error) {
    console.error("[updateProductUnitAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update unit"
    )
  }
}

export async function toggleProductActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        id: z.string().uuid("Invalid product ID"),
        isActive: z.boolean(),
      })
      .safeParse({ id, isActive })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid active status")
    }

    await db
      .update(products)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))

    await db.insert(auditLogs).values({
      action: isActive ? "ACTIVATE_PRODUCT" : "DEACTIVATE_PRODUCT",
      entity: "products",
      entityId: id,
      details: { isActive },
    })

    revalidatePath("/products")
    return actionSuccess({ id, isActive })
  } catch (error) {
    console.error("[toggleProductActiveAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update product status"
    )
  }
}

export async function reorderProductAction(
  id: string,
  direction: "up" | "down"
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        id: z.string().uuid("Invalid product ID"),
        direction: z.enum(["up", "down"]),
      })
      .safeParse({ id, direction })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid reorder parameters")
    }

    // Get all products ordered by sortOrder
    const allProducts = await db
      .select({ id: products.id, sortOrder: products.sortOrder })
      .from(products)
      .orderBy(asc(products.sortOrder), asc(products.name))

    const currentIndex = allProducts.findIndex((p) => p.id === id)
    if (currentIndex === -1) {
      return actionError("Product not found")
    }

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1
    if (targetIndex < 0 || targetIndex >= allProducts.length) {
      // Already at the boundary
      return actionSuccess({ id })
    }

    const currentItem = allProducts[currentIndex]
    const targetItem = allProducts[targetIndex]

    // Swap sortOrder atomically in a transaction
    const currentOrder = currentItem.sortOrder
    const targetOrder = targetItem.sortOrder === currentOrder
      ? (direction === "up" ? currentOrder - 1 : currentOrder + 1)
      : targetItem.sortOrder

    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({ sortOrder: targetOrder, updatedAt: new Date() })
        .where(eq(products.id, currentItem.id))

      await tx
        .update(products)
        .set({ sortOrder: currentOrder, updatedAt: new Date() })
        .where(eq(products.id, targetItem.id))
    })

    revalidatePath("/products")
    return actionSuccess({ id })
  } catch (error) {
    console.error("[reorderProductAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to reorder product"
    )
  }
}
