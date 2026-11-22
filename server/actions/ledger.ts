"use server"

import { db } from "@/db"
import { dailyLedgers, auditLogs } from "@/db/schema"
import { saveDailyLedgerSchema } from "@/lib/validations/daily-ledgers"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { actionError, actionSuccess, type ActionResult } from "@/server/types"
import { isAuthenticated } from "@/server/auth"
import { z } from "zod"

/**
 * Upsert daily ledger record on date.
 */
export async function saveDailyLedgerAction(rawInput: unknown): Promise<ActionResult<{ date: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parsed = saveDailyLedgerSchema.safeParse(rawInput)
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid daily ledger input"
      return actionError(msg)
    }

    const data = parsed.data

    // Atomic upsert with onConflictDoUpdate on unique date column (race-condition free)
    await db
      .insert(dailyLedgers)
      .values({
        date: data.date,
        stockPurchased: data.stockPurchased,
        cashReceived: data.cashReceived,
        upiReceived: data.upiReceived,
        cardReceived: data.cardReceived,
        otherExpenses: data.otherExpenses,
        notes: data.notes || null,
      })
      .onConflictDoUpdate({
        target: dailyLedgers.date,
        set: {
          stockPurchased: data.stockPurchased,
          cashReceived: data.cashReceived,
          upiReceived: data.upiReceived,
          cardReceived: data.cardReceived,
          otherExpenses: data.otherExpenses,
          notes: data.notes || null,
          updatedAt: new Date(),
        },
      })

    // Audit log
    try {
      await db.insert(auditLogs).values({
        action: "SAVE_DAILY_LEDGER",
        entity: "daily_ledgers",
        entityId: data.date,
        details: {
          date: data.date,
          stockPurchased: data.stockPurchased,
          cashReceived: data.cashReceived,
          upiReceived: data.upiReceived,
          cardReceived: data.cardReceived,
          otherExpenses: data.otherExpenses,
          notes: data.notes || null,
        },
      })
    } catch (auditErr) {
      console.warn("[saveDailyLedgerAction] Failed to write audit log:", auditErr)
    }

    revalidatePath("/daily-ledger")
    revalidatePath("/ledger")
    revalidatePath("/")
    revalidatePath("/reports")

    return actionSuccess({ date: data.date })
  } catch (error) {
    console.error("[saveDailyLedgerAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to save daily ledger entry")
  }
}

/**
 * Delete a daily ledger entry for a date.
 */
export async function deleteDailyLedgerAction(dateString: string): Promise<ActionResult<{ date: string }>> {
  try {
    if (!(await isAuthenticated())) {
      return actionError("Unauthorized: Please log in to perform this action")
    }

    const parseRes = z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (expected YYYY-MM-DD)")
      .safeParse(dateString)

    if (!parseRes.success) {
      return actionError(parseRes.error.issues[0]?.message || "Invalid date provided")
    }

    const validatedDate = parseRes.data
    await db.delete(dailyLedgers).where(eq(dailyLedgers.date, validatedDate))

    try {
      await db.insert(auditLogs).values({
        action: "DELETE_DAILY_LEDGER",
        entity: "daily_ledgers",
        entityId: validatedDate,
        details: { date: validatedDate },
      })
    } catch (auditErr) {
      console.warn("[deleteDailyLedgerAction] Failed to write audit log:", auditErr)
    }

    revalidatePath("/daily-ledger")
    revalidatePath("/ledger")
    revalidatePath("/")
    revalidatePath("/reports")

    return actionSuccess({ date: validatedDate })
  } catch (error) {
    console.error("[deleteDailyLedgerAction] Error:", error)
    return actionError(error instanceof Error ? error.message : "Failed to delete daily ledger entry")
  }
}
