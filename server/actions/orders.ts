"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/db"
import {
  orders,
  orderItems,
  products,
  customerRates,
  customers,
  monthlyKhatas,
  payments,
  auditLogs,
} from "@/db/schema"
import { saveDayOrdersSchema } from "@/lib/validations/orders"
import { actionSuccess, actionError, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"
import { monthKeyIST, startAndEndOfMonth } from "@/lib/dates"
import {
  calculateClosingBalance,
  getPreviousMonthKey,
} from "@/lib/khata"
import { getYesterdayOrders } from "@/server/queries/orders"
import { eq, and, gte, lte } from "drizzle-orm"
import { z } from "zod"

export async function saveDayOrdersAction(
  rawInput: unknown
): Promise<ActionResult<{ date: string; savedCustomersCount: number }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = saveDayOrdersSchema.safeParse(rawInput)
    if (!parseRes.success) {
      const firstError = parseRes.error.issues[0]?.message || "Invalid order entry input"
      return actionError(firstError)
    }

    const { date, entries } = parseRes.data
    const month = monthKeyIST(date)
    const { startDay, endDay } = startAndEndOfMonth(month)

    // Execute everything in a single Drizzle transaction using neon-serverless Pool driver
    const savedCustomersCount = await db.transaction(async (tx) => {
      // 1. Month Lock Rule: Check if month is closed
      const closedKhata = await tx
        .select({ id: monthlyKhatas.id })
        .from(monthlyKhatas)
        .where(
          and(
            eq(monthlyKhatas.month, month),
            eq(monthlyKhatas.status, "CLOSED")
          )
        )
        .limit(1)

      if (closedKhata.length > 0) {
        throw new Error(
          `Month ${month} is currently CLOSED. You must reopen the month in Monthly Khata before adding or editing daily orders.`
        )
      }

      // 2. Fetch product rates and special rates
      const allProducts = await tx.select().from(products)
      const productRateMap = new Map(allProducts.map((p) => [p.id, p.defaultRate]))

      const allSpecialRates = await tx.select().from(customerRates)
      const specialRateMap = new Map(
        allSpecialRates.map((r) => [`${r.customerId}:${r.productId}`, r.specialRate])
      )

      let savedCount = 0
      const affectedCustomerIds: string[] = []

      for (const entry of entries) {
        const { customerId, items } = entry
        const validItems = items.filter((item) => item.quantity > 0)
        affectedCustomerIds.push(customerId)

        if (validItems.length === 0) {
          // If all quantities are zero, remove order and items if existed
          const existingOrder = await tx
            .select({ id: orders.id })
            .from(orders)
            .where(and(eq(orders.customerId, customerId), eq(orders.date, date)))
            .limit(1)

          if (existingOrder.length > 0) {
            await tx.delete(orders).where(eq(orders.id, existingOrder[0].id))
          }
        } else {
          // Has items with quantity > 0: atomic upsert on (customerId, date)
          savedCount++
          const [upsertedOrder] = await tx
            .insert(orders)
            .values({
              customerId,
              date,
            })
            .onConflictDoUpdate({
              target: [orders.customerId, orders.date],
              set: { updatedAt: new Date() },
            })
            .returning({ id: orders.id })

          const orderId = upsertedOrder.id
          // Delete old items and insert fresh snapshots
          await tx.delete(orderItems).where(eq(orderItems.orderId, orderId))

          // Insert new order items with rateAtTime snapshot and computed paise amount
          const itemsToInsert = validItems.map((item) => {
            const effectiveRate =
              specialRateMap.get(`${customerId}:${item.productId}`) ??
              productRateMap.get(item.productId) ??
              0
            const amount = Math.round(item.quantity * effectiveRate)

            return {
              orderId,
              productId: item.productId,
              quantity: item.quantity.toString(),
              rateAtTime: effectiveRate,
              amount,
            }
          })

          if (itemsToInsert.length > 0) {
            await tx.insert(orderItems).values(itemsToInsert)
          }
        }
      }

      // 3. Recalculate Monthly Khata for affected customers (if month is open)
      const prevMonth = getPreviousMonthKey(month)

      for (const customerId of affectedCustomerIds) {
        // Calculate all billed amounts in this month via single joined query
        const allMonthItems = await tx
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

        const totalBilledInMonth = allMonthItems.reduce((acc, curr) => acc + curr.amount, 0)

        // Get customer profile openingBalance
        const custRes = await tx
          .select({ openingBalance: customers.openingBalance })
          .from(customers)
          .where(eq(customers.id, customerId))
          .limit(1)

        const custInitialOpening = custRes[0]?.openingBalance ?? 0

        // Check previous month khata closing balance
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

        // Check current khata
        const existingKhata = await tx
          .select()
          .from(monthlyKhatas)
          .where(
            and(
              eq(monthlyKhatas.customerId, customerId),
              eq(monthlyKhatas.month, month)
            )
          )
          .limit(1)

        const openingBalance = prevKhata.length > 0
          ? prevKhata[0].closingBalance
          : existingKhata.length > 0
          ? existingKhata[0].openingBalance
          : custInitialOpening

        // Get all payments in this month (split into regular and advance)
        const custPayments = await tx
          .select({ amount: payments.amount, mode: payments.mode })
          .from(payments)
          .where(
            and(
              eq(payments.customerId, customerId),
              eq(payments.khataMonth, month)
            )
          )

        let totalPaidInMonth = 0
        let advancePaidInMonth = 0
        for (const p of custPayments) {
          if (p.mode === "ADVANCE") {
            advancePaidInMonth += p.amount
          } else {
            totalPaidInMonth += p.amount
          }
        }

        const closingBalance = calculateClosingBalance({
          openingBalance,
          totalBilled: totalBilledInMonth,
          advancePaid: advancePaidInMonth,
          totalPaid: totalPaidInMonth,
        })

        if (existingKhata.length > 0) {
          await tx
            .update(monthlyKhatas)
            .set({
              openingBalance,
              totalBilled: totalBilledInMonth,
              advancePaid: advancePaidInMonth,
              totalPaid: totalPaidInMonth,
              closingBalance,
              updatedAt: new Date(),
            })
            .where(eq(monthlyKhatas.id, existingKhata[0].id))
        } else if (totalBilledInMonth > 0 || totalPaidInMonth > 0 || advancePaidInMonth > 0 || openingBalance !== 0) {
          await tx.insert(monthlyKhatas).values({
            customerId,
            month,
            openingBalance,
            totalBilled: totalBilledInMonth,
            advancePaid: advancePaidInMonth,
            totalPaid: totalPaidInMonth,
            closingBalance,
            status: "OPEN",
          })
        }
      }

      // 4. Audit Log
      await tx.insert(auditLogs).values({
        action: "SAVE_DAY_ORDERS",
        entity: "orders",
        entityId: date,
        details: { date, savedCustomersCount: savedCount },
      })

      return savedCount
    })

    revalidatePath("/daily-orders")
    revalidatePath("/orders")
    revalidatePath("/khata")
    revalidatePath("/")
    revalidatePath("/reports")

    return actionSuccess({ date, savedCustomersCount })
  } catch (error) {
    console.error("[saveDayOrdersAction] Error:", error)
    return actionError(
      error instanceof Error ? error.message : "Failed to save daily orders"
    )
  }
}

export async function copyYesterdayOrdersAction(
  currentDate: string
): Promise<ActionResult<Record<string, number>>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format").safeParse(currentDate)
    if (!parseRes.success) {
      return actionError("Invalid date provided")
    }

    const quantities = await getYesterdayOrders(currentDate)
    return actionSuccess(quantities)
  } catch (error) {
    console.error("[copyYesterdayOrdersAction] Error:", error)
    return actionError("Failed to copy yesterday's orders")
  }
}
