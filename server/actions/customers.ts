"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/db"
import { customers, customerRates, auditLogs } from "@/db/schema"
import {
  createCustomerSchema,
  updateCustomerSchema,
  setCustomerRateSchema,
  normalizePhone,
} from "@/lib/validations"
import { actionSuccess, actionError, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"
import { eq, and } from "drizzle-orm"
import { z } from "zod"

export async function createCustomerAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = createCustomerSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid input"
      return actionError(firstError)
    }

    const input = parseRes.data
    const normalizedPhone = normalizePhone(input.phone)
    const normalizedAltPhone = input.alternatePhone ? normalizePhone(input.alternatePhone) : null

    // Check duplicate phone
    const existing = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.phone, normalizedPhone))
      .limit(1)

    if (existing.length > 0) {
      return actionError(`Customer with phone number ${normalizedPhone} already exists`)
    }

    const [created] = await db
      .insert(customers)
      .values({
        name: input.name,
        phone: normalizedPhone,
        alternatePhone: normalizedAltPhone,
        email: input.email || null,
        addressLine1: input.addressLine1 || null,
        addressLine2: input.addressLine2 || null,
        area: input.area || null,
        city: input.city || null,
        pincode: input.pincode || null,
        notes: input.notes || null,
        language: input.language,
        isActive: input.isActive,
        openingBalance: input.openingBalance,
      })
      .returning({ id: customers.id })

    // Audit log
    await db.insert(auditLogs).values({
      action: "CREATE_CUSTOMER",
      entity: "customers",
      entityId: created.id,
      details: { name: input.name, phone: input.phone },
    })

    revalidatePath("/customers")
    revalidatePath("/")
    return actionSuccess({ id: created.id })
  } catch (error) {
    console.error("[createCustomerAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to create customer"
    )
  }
}

export async function updateCustomerAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = updateCustomerSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid input"
      return actionError(firstError)
    }

    const { id, ...data } = parseRes.data

    const normalizedPhone = data.phone ? normalizePhone(data.phone) : undefined
    const normalizedAltPhone = data.alternatePhone ? normalizePhone(data.alternatePhone) : data.alternatePhone

    if (normalizedPhone) {
      // Check duplicate phone for other customer
      const existing = await db
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.phone, normalizedPhone))
        .limit(1)

      if (existing.length > 0 && existing[0].id !== id) {
        return actionError(`Phone number ${normalizedPhone} is already used by another customer`)
      }
    }

    await db
      .update(customers)
      .set({
        ...(data.name && { name: data.name }),
        ...(normalizedPhone && { phone: normalizedPhone }),
        ...(normalizedAltPhone !== undefined && { alternatePhone: normalizedAltPhone || null }),
        ...(data.email !== undefined && { email: data.email || null }),
        ...(data.addressLine1 !== undefined && { addressLine1: data.addressLine1 || null }),
        ...(data.addressLine2 !== undefined && { addressLine2: data.addressLine2 || null }),
        ...(data.area !== undefined && { area: data.area || null }),
        ...(data.city !== undefined && { city: data.city || null }),
        ...(data.pincode !== undefined && { pincode: data.pincode || null }),
        ...(data.notes !== undefined && { notes: data.notes || null }),
        ...(data.language && { language: data.language }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.openingBalance !== undefined && { openingBalance: data.openingBalance }),
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))

    // Audit log
    await db.insert(auditLogs).values({
      action: "UPDATE_CUSTOMER",
      entity: "customers",
      entityId: id,
      details: data,
    })

    revalidatePath("/customers")
    revalidatePath(`/customers/${id}`)
    return actionSuccess({ id })
  } catch (error) {
    console.error("[updateCustomerAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update customer"
    )
  }
}

export async function toggleCustomerActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        id: z.string().uuid("Invalid customer ID"),
        isActive: z.boolean(),
      })
      .safeParse({ id, isActive })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid input")
    }

    await db
      .update(customers)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))

    await db.insert(auditLogs).values({
      action: isActive ? "ACTIVATE_CUSTOMER" : "DEACTIVATE_CUSTOMER",
      entity: "customers",
      entityId: id,
      details: { isActive },
    })

    revalidatePath("/customers")
    revalidatePath(`/customers/${id}`)
    return actionSuccess({ id, isActive })
  } catch (error) {
    console.error("[toggleCustomerActiveAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to update customer status"
    )
  }
}

export async function saveCustomerSpecialRateAction(
  rawInput: unknown
): Promise<ActionResult<{ customerId: string; productId: string; specialRate: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = setCustomerRateSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid input"
      return actionError(firstError)
    }

    const { customerId, productId, specialRate } = parseRes.data

    // Atomic upsert with onConflictDoUpdate on unique (customerId, productId) (race-condition free)
    await db
      .insert(customerRates)
      .values({
        customerId,
        productId,
        specialRate,
      })
      .onConflictDoUpdate({
        target: [customerRates.customerId, customerRates.productId],
        set: {
          specialRate,
          updatedAt: new Date(),
        },
      })

    await db.insert(auditLogs).values({
      action: "SET_SPECIAL_RATE",
      entity: "customer_rates",
      entityId: `${customerId}:${productId}`,
      details: { specialRate },
    })

    revalidatePath(`/customers/${customerId}`)
    return actionSuccess({ customerId, productId, specialRate })
  } catch (error) {
    console.error("[saveCustomerSpecialRateAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to save special rate"
    )
  }
}

export async function deleteCustomerSpecialRateAction(
  customerId: string,
  productId: string
): Promise<ActionResult<{ customerId: string; productId: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .object({
        customerId: z.string().uuid("Invalid customer ID"),
        productId: z.string().uuid("Invalid product ID"),
      })
      .safeParse({ customerId, productId })

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid IDs")
    }

    await db
      .delete(customerRates)
      .where(
        and(
          eq(customerRates.customerId, customerId),
          eq(customerRates.productId, productId)
        )
      )

    await db.insert(auditLogs).values({
      action: "DELETE_SPECIAL_RATE",
      entity: "customer_rates",
      entityId: `${customerId}:${productId}`,
    })

    revalidatePath(`/customers/${customerId}`)
    return actionSuccess({ customerId, productId })
  } catch (error) {
    console.error("[deleteCustomerSpecialRateAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to remove special rate"
    )
  }
}
