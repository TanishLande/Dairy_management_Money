"use server"

import { db } from "@/db"
import {
  monthlyKhatas,
  payments,
  auditLogs,
  customers,
  orders,
  orderItems,
} from "@/db/schema"
import { eq, and, gte, lte } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import {
  createPaymentSchema,
  updatePaymentSchema,
  deletePaymentSchema,
} from "@/lib/validations/monthly-khatas"
import {
  calculateClosingBalance,
  getPreviousMonthKey,
  getNextMonthKey,
} from "@/lib/khata"
import { startAndEndOfMonth } from "@/lib/dates"
import { actionError, actionSuccess, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"

/**
 * Record a payment (Cash, UPI, Card, Bank, Advance).
 * Saves in a transaction and updates the customer's monthly khata immediately.
 */
export async function recordPaymentAction(
  rawInput: unknown
): Promise<ActionResult<{ paymentId: string; customerId: string; amount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = createPaymentSchema.safeParse(rawInput)
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid payment details"
      return actionError(msg)
    }

    const { customerId, khataMonth, date, amount, mode, reference, notes } = parsed.data
    const targetMonth = khataMonth || date.slice(0, 7)

    return await db.transaction(async (tx) => {
      // 1. Check if month is CLOSED
      const existingKhata = await tx
        .select()
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.customerId, customerId),
            eq(monthlyKhatas.month, targetMonth)
          )
        )
        .limit(1)

      if (existingKhata.length > 0 && existingKhata[0].status === "CLOSED") {
        return actionError(
          `Khata for month ${targetMonth} is CLOSED. Please reopen the month before recording payments.`
        )
      }

      // 2. Insert into payments
      const [insertedPayment] = await tx
        .insert(payments)
        .values({
          customerId,
          khataMonth: targetMonth,
          date,
          amount,
          mode,
          reference: reference || null,
          notes: notes || null,
        })
        .returning({ id: payments.id })

      // 3. Recalculate customer's month khata
      // Fetch customer opening balance
      const custRes = await tx
        .select({ initialOpeningBalance: customers.openingBalance })
        .from(customers)
        .where(eq(customers.id, customerId))
        .limit(1)

      const initialOpening = custRes[0]?.initialOpeningBalance || 0

      // Fetch previous month's closing
      const prevMonth = getPreviousMonthKey(targetMonth)
      const prevKhata = await tx
        .select({ closingBalance: monthlyKhatas.closingBalance })
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.customerId, customerId),
            eq(monthlyKhatas.month, prevMonth)
          )
        )
        .limit(1)

      const openingBalance = prevKhata.length > 0
        ? prevKhata[0].closingBalance
        : existingKhata.length > 0
        ? existingKhata[0].openingBalance
        : initialOpening

      // Fetch month's total billed
      const { startDay, endDay } = startAndEndOfMonth(targetMonth)
      const orderSums = await tx
        .select({ amount: orderItems.amount })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(
          and(
            eq(orders.customerId, customerId),
            gte(orders.date, startDay),
            lte(orders.date, endDay)
          )
        )

      const totalBilled = orderSums.reduce((sum, it) => sum + it.amount, 0)

      // Fetch all payments for this month
      const allMonthPayments = await tx
        .select({ amount: payments.amount, mode: payments.mode })
        .from(payments)
        .where(
          and(
            eq(payments.customerId, customerId),
            eq(payments.khataMonth, targetMonth)
          )
        )

      let totalPaid = 0
      let advancePaid = 0

      for (const p of allMonthPayments) {
        if (p.mode === "ADVANCE") {
          advancePaid += p.amount
        } else {
          totalPaid += p.amount
        }
      }

      const closingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      // Upsert monthly_khatas
      if (existingKhata.length > 0) {
        await tx
          .update(monthlyKhatas)
          .set({
            openingBalance,
            totalBilled,
            advancePaid,
            totalPaid,
            closingBalance,
            updatedAt: new Date(),
          })
          .where(eq(monthlyKhatas.id, existingKhata[0].id))
      } else {
        await tx.insert(monthlyKhatas).values({
          customerId,
          month: targetMonth,
          openingBalance,
          totalBilled,
          advancePaid,
          totalPaid,
          closingBalance,
          status: "OPEN",
        })
      }

      // 4. Audit Log
      await tx.insert(auditLogs).values({
        action: "RECORD_PAYMENT",
        entity: "payments",
        entityId: insertedPayment.id,
        details: {
          customerId,
          amount,
          mode,
          date,
          khataMonth: targetMonth,
          reference,
          closingBalance,
        },
      })

      revalidatePath("/monthly-khata")
      revalidatePath(`/monthly-khata/${customerId}`)
      revalidatePath("/khata")
      revalidatePath(`/khata/${customerId}`)
      revalidatePath("/dues")
      revalidatePath("/customers")
      revalidatePath(`/customers/${customerId}`)
      revalidatePath("/")

      return actionSuccess({
        paymentId: insertedPayment.id,
        customerId,
        amount,
      })
    })
  } catch (error) {
    console.error("[recordPaymentAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to record payment"
    )
  }
}

/**
 * Close Month in a single transaction:
 * - Snapshots each customer into monthly_khatas with status = CLOSED
 * - Carries forward closing balances as next month's opening balances
 * - Writes to audit_logs
 */
export async function closeMonthAction(monthKey: string): Promise<ActionResult<{ month: string; customersCount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const nextMonth = getNextMonthKey(monthKey)
    const prevMonth = getPreviousMonthKey(monthKey)
    const { startDay, endDay } = startAndEndOfMonth(monthKey)

    return await db.transaction(async (tx) => {
      // 1. Fetch active customers
      const allCustomers = await tx
        .select({
          id: customers.id,
          openingBalance: customers.openingBalance,
        })
        .from(customers)
        .where(eq(customers.isActive, true))

      // 2. Fetch existing khatas for this month & previous month
      const currentKhatas = await tx
        .select()
        .from(monthlyKhatas)
        .where(eq(monthlyKhatas.month, monthKey))

      const currentMap = new Map(currentKhatas.map((k) => [k.customerId, k]))

      const prevKhatas = await tx
        .select()
        .from(monthlyKhatas)
        .where(eq(monthlyKhatas.month, prevMonth))

      const prevMap = new Map(prevKhatas.map((k) => [k.customerId, k.closingBalance]))

      // 3. Fetch order sums in date range
      const orderSums = await tx
        .select({
          customerId: orders.customerId,
          amount: orderItems.amount,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(and(gte(orders.date, startDay), lte(orders.date, endDay)))

      const billedMap = new Map<string, number>()
      for (const it of orderSums) {
        billedMap.set(it.customerId, (billedMap.get(it.customerId) || 0) + it.amount)
      }

      // 4. Fetch payments for this month
      const monthPayments = await tx
        .select({
          customerId: payments.customerId,
          amount: payments.amount,
          mode: payments.mode,
        })
        .from(payments)
        .where(eq(payments.khataMonth, monthKey))

      const payMap = new Map<string, { totalPaid: number; advancePaid: number }>()
      for (const p of monthPayments) {
        const cur = payMap.get(p.customerId) || { totalPaid: 0, advancePaid: 0 }
        if (p.mode === "ADVANCE") {
          cur.advancePaid += p.amount
        } else {
          cur.totalPaid += p.amount
        }
        payMap.set(p.customerId, cur)
      }

      const closedAt = new Date()

      for (const cust of allCustomers) {
        const existing = currentMap.get(cust.id)

        // Opening balance
        let openingBalance = cust.openingBalance
        if (prevMap.has(cust.id)) {
          openingBalance = prevMap.get(cust.id)!
        } else if (existing) {
          openingBalance = existing.openingBalance
        }

        const totalBilled = billedMap.get(cust.id) || 0
        const paymentsInfo = payMap.get(cust.id) || { totalPaid: 0, advancePaid: 0 }
        const totalPaid = paymentsInfo.totalPaid
        const advancePaid = paymentsInfo.advancePaid

        const closingBalance = calculateClosingBalance({
          openingBalance,
          totalBilled,
          advancePaid,
          totalPaid,
        })

        // Snapshot current month as CLOSED
        if (existing) {
          await tx
            .update(monthlyKhatas)
            .set({
              openingBalance,
              totalBilled,
              advancePaid,
              totalPaid,
              closingBalance,
              status: "CLOSED",
              closedAt,
              updatedAt: closedAt,
            })
            .where(eq(monthlyKhatas.id, existing.id))
        } else {
          await tx.insert(monthlyKhatas).values({
            customerId: cust.id,
            month: monthKey,
            openingBalance,
            totalBilled,
            advancePaid,
            totalPaid,
            closingBalance,
            status: "CLOSED",
            closedAt,
          })
        }

        // Carry forward to next month
        const nextKhata = await tx
          .select({
            id: monthlyKhatas.id,
            totalBilled: monthlyKhatas.totalBilled,
            advancePaid: monthlyKhatas.advancePaid,
            totalPaid: monthlyKhatas.totalPaid,
          })
          .from(monthlyKhatas)
          .where(
            and(
              eq(monthlyKhatas.customerId, cust.id),
              eq(monthlyKhatas.month, nextMonth)
            )
          )
          .limit(1)

        if (nextKhata.length > 0) {
          const nextOpening = closingBalance
          const nextBilled = nextKhata[0].totalBilled
          const nextAdvance = nextKhata[0].advancePaid
          const nextPaid = nextKhata[0].totalPaid
          const nextClosing = calculateClosingBalance({
            openingBalance: nextOpening,
            totalBilled: nextBilled,
            advancePaid: nextAdvance,
            totalPaid: nextPaid,
          })
          await tx
            .update(monthlyKhatas)
            .set({
              openingBalance: nextOpening,
              closingBalance: nextClosing,
              updatedAt: closedAt,
            })
            .where(eq(monthlyKhatas.id, nextKhata[0].id))
        } else {
          const nextClosing = closingBalance

          await tx.insert(monthlyKhatas).values({
            customerId: cust.id,
            month: nextMonth,
            openingBalance: closingBalance,
            totalBilled: 0,
            advancePaid: 0,
            totalPaid: 0,
            closingBalance: nextClosing,
            status: "OPEN",
          })
        }
      }

      // Write audit log
      await tx.insert(auditLogs).values({
        action: "CLOSE_MONTH",
        entity: "monthly_khatas",
        entityId: monthKey,
        details: {
          month: monthKey,
          nextMonth,
          customersCount: allCustomers.length,
          closedAt: closedAt.toISOString(),
        },
      })

      revalidatePath("/monthly-khata")
      revalidatePath("/khata")
      revalidatePath("/daily-orders")
      revalidatePath("/orders")
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({
        month: monthKey,
        customersCount: allCustomers.length,
      })
    })
  } catch (error) {
    console.error("[closeMonthAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to close month"
    )
  }
}

/**
 * Reopen Month:
 * - Marks all monthly_khatas for monthKey as OPEN
 * - Clears closedAt
 * - Writes to audit_logs
 */
export async function reopenMonthAction(monthKey: string): Promise<ActionResult<{ month: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    return await db.transaction(async (tx) => {
      await tx
        .update(monthlyKhatas)
        .set({
          status: "OPEN",
          closedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(monthlyKhatas.month, monthKey))

      await tx.insert(auditLogs).values({
        action: "REOPEN_MONTH",
        entity: "monthly_khatas",
        entityId: monthKey,
        details: {
          month: monthKey,
          reopenedAt: new Date().toISOString(),
        },
      })

      revalidatePath("/monthly-khata")
      revalidatePath("/khata")
      revalidatePath("/daily-orders")
      revalidatePath("/orders")
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({ month: monthKey })
    })
  } catch (error) {
    console.error("[reopenMonthAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to reopen month"
    )
  }
}


/**
 * Edit an existing payment record.
 * Recalculates the affected customer's monthly khata and writes to audit_logs.
 */
export async function editPaymentAction(
  rawInput: unknown
): Promise<ActionResult<{ paymentId: string; amount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = updatePaymentSchema.safeParse(rawInput)
    if (!parsed.success) {
      return actionError(parsed.error.issues[0]?.message || "Invalid payment details")
    }

    const { id, amount, mode, date, reference, notes } = parsed.data

    return await db.transaction(async (tx) => {
      const existingPayments = await tx
        .select()
        .from(payments)
        .where(eq(payments.id, id))
        .limit(1)

      if (existingPayments.length === 0) {
        return actionError("Payment record not found")
      }

      const payment = existingPayments[0]
      const customerId = payment.customerId
      const targetMonth = payment.khataMonth || payment.date.slice(0, 7)

      // Check if month is closed
      const existingKhata = await tx
        .select()
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.customerId, customerId),
            eq(monthlyKhatas.month, targetMonth)
          )
        )
        .limit(1)

      if (existingKhata.length > 0 && existingKhata[0].status === "CLOSED") {
        return actionError(`Khata for month ${targetMonth} is CLOSED. Cannot edit payment.`)
      }

      // Update payment
      await tx
        .update(payments)
        .set({
          amount,
          mode,
          date,
          reference: reference || null,
          notes: notes || null,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, id))

      // Recalculate customer's monthly khata
      const allMonthPayments = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.customerId, customerId),
            eq(payments.khataMonth, targetMonth)
          )
        )

      let totalPaid = 0
      let advancePaid = 0
      for (const p of allMonthPayments) {
        if (p.mode === "ADVANCE") advancePaid += p.amount
        else totalPaid += p.amount
      }

      const openingBalance = existingKhata[0]?.openingBalance || 0
      const totalBilled = existingKhata[0]?.totalBilled || 0
      const closingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      if (existingKhata.length > 0) {
        await tx
          .update(monthlyKhatas)
          .set({
            advancePaid,
            totalPaid,
            closingBalance,
            updatedAt: new Date(),
          })
          .where(eq(monthlyKhatas.id, existingKhata[0].id))
      }

      // Audit Log
      await tx.insert(auditLogs).values({
        action: "EDIT_PAYMENT",
        entity: "payments",
        entityId: id,
        details: {
          previousAmount: payment.amount,
          newAmount: amount,
          previousMode: payment.mode,
          newMode: mode,
          customerId,
          khataMonth: targetMonth,
        },
      })

      revalidatePath("/monthly-khata")
      revalidatePath(`/monthly-khata/${customerId}`)
      revalidatePath("/khata")
      revalidatePath(`/khata/${customerId}`)
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({ paymentId: id, amount })
    })
  } catch (error) {
    console.error("[editPaymentAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to edit payment")
  }
}

/**
 * Delete a payment record.
 * Recalculates the affected customer's monthly khata and writes to audit_logs.
 */
export async function deletePaymentAction(
  rawInput: unknown
): Promise<ActionResult<{ paymentId: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = deletePaymentSchema.safeParse(rawInput)
    if (!parsed.success) {
      return actionError(parsed.error.issues[0]?.message || "Invalid payment ID")
    }

    const { id } = parsed.data

    return await db.transaction(async (tx) => {
      const existingPayments = await tx
        .select()
        .from(payments)
        .where(eq(payments.id, id))
        .limit(1)

      if (existingPayments.length === 0) {
        return actionError("Payment record not found")
      }

      const payment = existingPayments[0]
      const customerId = payment.customerId
      const targetMonth = payment.khataMonth || payment.date.slice(0, 7)

      // Check if month is closed
      const existingKhata = await tx
        .select()
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.customerId, customerId),
            eq(monthlyKhatas.month, targetMonth)
          )
        )
        .limit(1)

      if (existingKhata.length > 0 && existingKhata[0].status === "CLOSED") {
        return actionError(`Khata for month ${targetMonth} is CLOSED. Cannot delete payment.`)
      }

      // Delete payment
      await tx.delete(payments).where(eq(payments.id, id))

      // Recalculate customer's monthly khata
      const allMonthPayments = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.customerId, customerId),
            eq(payments.khataMonth, targetMonth)
          )
        )

      let totalPaid = 0
      let advancePaid = 0
      for (const p of allMonthPayments) {
        if (p.mode === "ADVANCE") advancePaid += p.amount
        else totalPaid += p.amount
      }

      const openingBalance = existingKhata[0]?.openingBalance || 0
      const totalBilled = existingKhata[0]?.totalBilled || 0
      const closingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      if (existingKhata.length > 0) {
        await tx
          .update(monthlyKhatas)
          .set({
            advancePaid,
            totalPaid,
            closingBalance,
            updatedAt: new Date(),
          })
          .where(eq(monthlyKhatas.id, existingKhata[0].id))
      }

      // Audit Log
      await tx.insert(auditLogs).values({
        action: "DELETE_PAYMENT",
        entity: "payments",
        entityId: id,
        details: {
          deletedAmount: payment.amount,
          deletedMode: payment.mode,
          customerId,
          khataMonth: targetMonth,
        },
      })

      revalidatePath("/monthly-khata")
      revalidatePath(`/monthly-khata/${customerId}`)
      revalidatePath("/khata")
      revalidatePath(`/khata/${customerId}`)
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({ paymentId: id })
    })
  } catch (error) {
    console.error("[deletePaymentAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to delete payment")
  }
}

const khataRowUpdateSchema = z.object({
  customerId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Invalid month (YYYY-MM)"),
  totalBilled: z.number().min(0), // in paise
  advancePaid: z.number().min(0), // in paise
  totalPaid: z.number().min(0).default(0), // in paise
  openingBalance: z.number().optional(), // in paise
})

const batchKhataUpdateSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Invalid month (YYYY-MM)"),
  rows: z.array(khataRowUpdateSchema),
})

/**
 * Direct Excel-style save for a single customer khata row.
 * Owner enters monthly bill and advance; closing balance is auto-computed.
 */
export async function saveCustomerKhataRowAction(
  rawInput: unknown
): Promise<ActionResult<{ customerId: string; closingBalance: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = khataRowUpdateSchema.safeParse(rawInput)
    if (!parsed.success) {
      return actionError(parsed.error.issues[0]?.message || "Invalid khata row data")
    }

    const { customerId, month, totalBilled, advancePaid, totalPaid } = parsed.data

    return await db.transaction(async (tx) => {
      // 1. Fetch existing khata row
      const existing = await tx
        .select()
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.customerId, customerId),
            eq(monthlyKhatas.month, month)
          )
        )
        .limit(1)

      let openingBalance = parsed.data.openingBalance

      if (openingBalance === undefined) {
        if (existing.length > 0) {
          openingBalance = existing[0].openingBalance
        } else {
          // Check previous month closing or customer initial opening balance
          const prevMonth = getPreviousMonthKey(month)
          const prevKhata = await tx
            .select({ closingBalance: monthlyKhatas.closingBalance })
            .from(monthlyKhatas)
            .where(
              and(
                eq(monthlyKhatas.customerId, customerId),
                eq(monthlyKhatas.month, prevMonth)
              )
            )
            .limit(1)

          if (prevKhata.length > 0) {
            openingBalance = prevKhata[0].closingBalance
          } else {
            const cust = await tx
              .select({ openingBalance: customers.openingBalance })
              .from(customers)
              .where(eq(customers.id, customerId))
              .limit(1)
            openingBalance = cust[0]?.openingBalance || 0
          }
        }
      }

      const closingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      if (existing.length > 0) {
        if (existing[0].status === "CLOSED") {
          return actionError("Cannot edit a closed month. Reopen month first.")
        }

        await tx
          .update(monthlyKhatas)
          .set({
            totalBilled,
            advancePaid,
            totalPaid,
            closingBalance,
            updatedAt: new Date(),
          })
          .where(eq(monthlyKhatas.id, existing[0].id))
      } else {
        await tx.insert(monthlyKhatas).values({
          customerId,
          month,
          openingBalance,
          totalBilled,
          advancePaid,
          totalPaid,
          closingBalance,
          status: "OPEN",
        })
      }

      revalidatePath("/monthly-khata")
      revalidatePath(`/monthly-khata/${customerId}`)
      revalidatePath("/khata")
      revalidatePath(`/khata/${customerId}`)
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({ customerId, closingBalance })
    })
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Failed to save khata row"
    )
  }
}

/**
 * Direct Excel-style batch save for all customer rows in a month.
 */
export async function batchSaveCustomerKhataAction(
  rawInput: unknown
): Promise<ActionResult<{ updatedCount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = batchKhataUpdateSchema.safeParse(rawInput)
    if (!parsed.success) {
      return actionError(parsed.error.issues[0]?.message || "Invalid batch khata data")
    }

    const { month, rows } = parsed.data

    return await db.transaction(async (tx) => {
      let count = 0

      // Fetch all existing rows for this month
      const existingRows = await tx
        .select()
        .from(monthlyKhatas)
        .where(eq(monthlyKhatas.month, month))

      const existingMap = new Map(existingRows.map((r) => [r.customerId, r]))

      // Fetch all customers for opening balances
      const allCust = await tx
        .select({ id: customers.id, openingBalance: customers.openingBalance })
        .from(customers)

      const custMap = new Map(allCust.map((c) => [c.id, c.openingBalance]))

      // Previous month
      const prevMonth = getPreviousMonthKey(month)
      const prevRows = await tx
        .select({ customerId: monthlyKhatas.customerId, closingBalance: monthlyKhatas.closingBalance })
        .from(monthlyKhatas)
        .where(eq(monthlyKhatas.month, prevMonth))

      const prevMap = new Map(prevRows.map((r) => [r.customerId, r.closingBalance]))

      for (const row of rows) {
        const existing = existingMap.get(row.customerId)

        let openingBalance = row.openingBalance
        if (openingBalance === undefined) {
          if (existing) {
            openingBalance = existing.openingBalance
          } else {
            const prevClosing = prevMap.get(row.customerId)
            openingBalance = prevClosing !== undefined ? prevClosing : (custMap.get(row.customerId) || 0)
          }
        }

        const closingBalance = calculateClosingBalance({
          openingBalance,
          totalBilled: row.totalBilled,
          advancePaid: row.advancePaid,
          totalPaid: row.totalPaid,
        })

        if (existing) {
          if (existing.status !== "CLOSED") {
            await tx
              .update(monthlyKhatas)
              .set({
                totalBilled: row.totalBilled,
                advancePaid: row.advancePaid,
                totalPaid: row.totalPaid,
                closingBalance,
                updatedAt: new Date(),
              })
              .where(eq(monthlyKhatas.id, existing.id))
            count++
          }
        } else {
          await tx.insert(monthlyKhatas).values({
            customerId: row.customerId,
            month,
            openingBalance,
            totalBilled: row.totalBilled,
            advancePaid: row.advancePaid,
            totalPaid: row.totalPaid,
            closingBalance,
            status: "OPEN",
          })
          count++
        }
      }

      revalidatePath("/monthly-khata")
      revalidatePath("/khata")
      revalidatePath("/dues")
      revalidatePath("/")

      return actionSuccess({ updatedCount: count })
    })
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Failed to batch save khata sheet"
    )
  }
}
