"use server"

import { db } from "@/db"
import { dailyInventoryIntake, dailyLedgers, auditLogs } from "@/db/schema"
import { eq, and } from "drizzle-orm"
import { z } from "zod"
import { actionError, actionSuccess, type ActionResult } from "@/server/types"
import { subDays, format, parseISO } from "date-fns"

const inventoryItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().min(0),
  rate: z.number().min(0), // in paise
  notes: z.string().optional(),
})

const saveDailyInventorySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  items: z.array(inventoryItemSchema),
  syncWithDailyLedger: z.boolean().default(true),
})

export async function saveDailyInventoryAction(
  rawInput: unknown
): Promise<ActionResult<{ totalAmountPaise: number; savedCount: number }>> {
  try {
    const parseRes = saveDailyInventorySchema.safeParse(rawInput)
    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid input")
    }

    const { date, items, syncWithDailyLedger } = parseRes.data

    let totalAmountPaise = 0
    let savedCount = 0

    await db.transaction(async (tx) => {
      // 1. Delete existing intake rows for this date to cleanly replace
      await tx
        .delete(dailyInventoryIntake)
        .where(eq(dailyInventoryIntake.date, date))

      // 2. Insert items with quantity > 0
      for (const item of items) {
        if (item.quantity > 0) {
          const itemAmount = Math.round(item.quantity * item.rate)
          totalAmountPaise += itemAmount
          savedCount++

          await tx.insert(dailyInventoryIntake).values({
            date,
            productId: item.productId,
            quantity: item.quantity.toString(),
            rate: item.rate,
            amount: itemAmount,
            notes: item.notes || null,
          })
        }
      }

      // 3. Auto-sync with daily_ledgers stockPurchased if requested
      if (syncWithDailyLedger) {
        const existingLedger = await tx
          .select({ id: dailyLedgers.id })
          .from(dailyLedgers)
          .where(eq(dailyLedgers.date, date))
          .limit(1)

        if (existingLedger.length > 0) {
          await tx
            .update(dailyLedgers)
            .set({ stockPurchased: totalAmountPaise })
            .where(eq(dailyLedgers.date, date))
        } else {
          await tx.insert(dailyLedgers).values({
            date,
            stockPurchased: totalAmountPaise,
            cashReceived: 0,
            upiReceived: 0,
            cardReceived: 0,
            otherExpenses: 0,
          })
        }
      }

      await tx.insert(auditLogs).values({
        action: "INVENTORY_INTAKE_SAVE",
        entity: "DAILY_INVENTORY",
        entityId: date,
        details: {
          date,
          itemCount: savedCount,
          totalAmountPaise,
          syncWithDailyLedger,
        },
      })
    })

    return actionSuccess({ totalAmountPaise, savedCount })
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Failed to save daily inventory intake"
    )
  }
}

export async function copyYesterdayInventoryAction(
  currentDate: string
): Promise<ActionResult<{ totalAmountPaise: number; savedCount: number }>> {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(currentDate)) {
      return actionError("Invalid date")
    }

    const prevDate = format(subDays(parseISO(currentDate), 1), "yyyy-MM-dd")

    const prevRows = await db
      .select()
      .from(dailyInventoryIntake)
      .where(eq(dailyInventoryIntake.date, prevDate))

    if (prevRows.length === 0) {
      return actionError(`No inventory intake records found for yesterday (${prevDate}).`)
    }

    const items = prevRows.map((r) => ({
      productId: r.productId,
      quantity: Number(r.quantity),
      rate: r.rate,
      notes: r.notes || undefined,
    }))

    return await saveDailyInventoryAction({
      date: currentDate,
      items,
      syncWithDailyLedger: true,
    })
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Failed to copy yesterday's inventory intake"
    )
  }
}
