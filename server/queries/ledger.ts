import { db } from "@/db"
import { dailyLedgers, orders, orderItems } from "@/db/schema"
import { eq, and, gte, lte, asc } from "drizzle-orm"
import { startAndEndOfMonth } from "@/lib/dates"

export interface DailyLedgerRecord {
  id?: string
  date: string
  stockPurchased: number // paise
  cashReceived: number // paise
  upiReceived: number // paise
  cardReceived: number // paise
  otherExpenses: number // paise
  notes: string | null
}

export interface DailyLedgerContext {
  date: string
  ledger: DailyLedgerRecord
  totalBilled: number // paise (from orders)
  totalReceived: number // paise (cash + upi + card)
  billedMinusReceived: number // paise (added to receivables)
  netCashflow: number // paise (received - stockPurchased - otherExpenses)
}

export interface MonthLedgerDayRow {
  date: string
  dayNumber: number
  stockPurchased: number // paise
  cashReceived: number // paise
  upiReceived: number // paise
  cardReceived: number // paise
  otherExpenses: number // paise
  totalReceived: number // paise
  totalBilled: number // paise
  billedMinusReceived: number // paise
  netCashflow: number // paise
  notes: string | null
  hasEntry: boolean
}

export interface MonthLedgerTotals {
  stockPurchased: number
  cashReceived: number
  upiReceived: number
  cardReceived: number
  otherExpenses: number
  totalReceived: number
  totalBilled: number
  billedMinusReceived: number
  netCashflow: number
}

export interface MonthLedgerData {
  monthKey: string
  days: MonthLedgerDayRow[]
  totals: MonthLedgerTotals
}

/**
 * Fetch daily ledger entry and computed order context for a single date (YYYY-MM-DD).
 */
export async function getDailyLedgerData(dateString: string): Promise<DailyLedgerContext> {
  const defaultRecord: DailyLedgerRecord = {
    date: dateString,
    stockPurchased: 0,
    cashReceived: 0,
    upiReceived: 0,
    cardReceived: 0,
    otherExpenses: 0,
    notes: null,
  }

  try {
    // Parallelize ledger and order items fetching
    const [existing, items] = await Promise.all([
      db
        .select()
        .from(dailyLedgers)
        .where(eq(dailyLedgers.date, dateString))
        .limit(1),

      db
        .select({ amount: orderItems.amount })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(eq(orders.date, dateString)),
    ])

    const ledger: DailyLedgerRecord = existing.length > 0
      ? {
          id: existing[0].id,
          date: existing[0].date,
          stockPurchased: existing[0].stockPurchased,
          cashReceived: existing[0].cashReceived,
          upiReceived: existing[0].upiReceived,
          cardReceived: existing[0].cardReceived,
          otherExpenses: existing[0].otherExpenses,
          notes: existing[0].notes,
        }
      : defaultRecord

    const totalBilled = items.reduce((sum, item) => sum + item.amount, 0)
    const totalReceived = ledger.cashReceived + ledger.upiReceived + ledger.cardReceived
    const billedMinusReceived = totalBilled - totalReceived
    const netCashflow = totalReceived - ledger.stockPurchased - ledger.otherExpenses

    return {
      date: dateString,
      ledger,
      totalBilled,
      totalReceived,
      billedMinusReceived,
      netCashflow,
    }
  } catch (error) {
    console.error(`[getDailyLedgerData] Failed for date ${dateString}:`, error)
    return {
      date: dateString,
      ledger: defaultRecord,
      totalBilled: 0,
      totalReceived: 0,
      billedMinusReceived: 0,
      netCashflow: 0,
    }
  }
}

/**
 * Fetch month ledger data: all days with orders and/or ledger entries, plus totals.
 */
export async function getMonthLedgerData(monthKey: string): Promise<MonthLedgerData> {
  const { startDay, endDay } = startAndEndOfMonth(monthKey)

  const emptyTotals: MonthLedgerTotals = {
    stockPurchased: 0,
    cashReceived: 0,
    upiReceived: 0,
    cardReceived: 0,
    otherExpenses: 0,
    totalReceived: 0,
    totalBilled: 0,
    billedMinusReceived: 0,
    netCashflow: 0,
  }

  try {
    // Fetch all ledger rows and order items for the month in parallel
    const [monthLedgers, monthOrderItems] = await Promise.all([
      db
        .select()
        .from(dailyLedgers)
        .where(and(gte(dailyLedgers.date, startDay), lte(dailyLedgers.date, endDay)))
        .orderBy(asc(dailyLedgers.date)),

      db
        .select({
          date: orders.date,
          amount: orderItems.amount,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(and(gte(orders.date, startDay), lte(orders.date, endDay))),
    ])

    const orderBilledMap = new Map<string, number>()
    for (const item of monthOrderItems) {
      const current = orderBilledMap.get(item.date) || 0
      orderBilledMap.set(item.date, current + item.amount)
    }

    const ledgerMap = new Map(monthLedgers.map((l) => [l.date, l]))

    // 3. Generate all days in month
    const [yearStr, monthStr] = monthKey.split("-")
    const year = parseInt(yearStr, 10)
    const month = parseInt(monthStr, 10)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

    const days: MonthLedgerDayRow[] = []
    const totals: MonthLedgerTotals = { ...emptyTotals }

    for (let d = 1; d <= daysInMonth; d++) {
      const dayPadded = d.toString().padStart(2, "0")
      const dayDate = `${monthKey}-${dayPadded}`

      const ledger = ledgerMap.get(dayDate)
      const stockPurchased = ledger?.stockPurchased || 0
      const cashReceived = ledger?.cashReceived || 0
      const upiReceived = ledger?.upiReceived || 0
      const cardReceived = ledger?.cardReceived || 0
      const otherExpenses = ledger?.otherExpenses || 0
      const notes = ledger?.notes || null
      const totalReceived = cashReceived + upiReceived + cardReceived

      const totalBilled = orderBilledMap.get(dayDate) || 0
      const billedMinusReceived = totalBilled - totalReceived
      const netCashflow = totalReceived - stockPurchased - otherExpenses

      const hasEntry = Boolean(ledger) || totalBilled > 0

      days.push({
        date: dayDate,
        dayNumber: d,
        stockPurchased,
        cashReceived,
        upiReceived,
        cardReceived,
        otherExpenses,
        totalReceived,
        totalBilled,
        billedMinusReceived,
        netCashflow,
        notes,
        hasEntry,
      })

      totals.stockPurchased += stockPurchased
      totals.cashReceived += cashReceived
      totals.upiReceived += upiReceived
      totals.cardReceived += cardReceived
      totals.otherExpenses += otherExpenses
      totals.totalReceived += totalReceived
      totals.totalBilled += totalBilled
      totals.billedMinusReceived += billedMinusReceived
      totals.netCashflow += netCashflow
    }

    return {
      monthKey,
      days,
      totals,
    }
  } catch (error) {
    console.error(`[getMonthLedgerData] Failed for month ${monthKey}:`, error)

    // Build empty month days
    const [yearStr, monthStr] = monthKey.split("-")
    const year = parseInt(yearStr, 10)
    const month = parseInt(monthStr, 10)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

    const fallbackDays: MonthLedgerDayRow[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dayPadded = d.toString().padStart(2, "0")
      fallbackDays.push({
        date: `${monthKey}-${dayPadded}`,
        dayNumber: d,
        stockPurchased: 0,
        cashReceived: 0,
        upiReceived: 0,
        cardReceived: 0,
        otherExpenses: 0,
        totalReceived: 0,
        totalBilled: 0,
        billedMinusReceived: 0,
        netCashflow: 0,
        notes: null,
        hasEntry: false,
      })
    }

    return {
      monthKey,
      days: fallbackDays,
      totals: emptyTotals,
    }
  }
}
