import { db } from "@/db"
import {
  customers,
  orders,
  orderItems,
  monthlyKhatas,
  payments,
  reminderLogs,
} from "@/db/schema"
import { eq, and, gte, lte, desc, asc } from "drizzle-orm"
import { todayIST, monthKeyIST, startAndEndOfMonth } from "@/lib/dates"
import { getPreviousMonthKey, calculateClosingBalance } from "@/lib/khata"
import {
  getAgeingBucket,
  getRiskLevel,
  calculateCollectionRate,
  calculateAgeingDistribution,
  type CustomerDueRow,
  type AgeingBucketSummary,
  DEFAULT_RISK_THRESHOLDS,
} from "@/lib/dues"

export interface PendingDuesPayload {
  monthKey: string
  today: string
  dues: CustomerDueRow[]
  kpis: {
    totalPending: number // in paise
    customersWithDues: number
    oldestDueAge: number // days
    collectedThisMonth: number // in paise
    collectionRate: number // percentage e.g. 88.0
    totalBilledMonth: number // in paise
  }
  ageingDistribution: AgeingBucketSummary[]
  areas: string[]
}

/**
 * Computes pending receivables, ageing analysis, and risk levels across all customers.
 */
export async function getPendingDuesData(): Promise<PendingDuesPayload> {
  const today = todayIST()
  const currentMonth = monthKeyIST(today)
  const previousMonth = getPreviousMonthKey(currentMonth)
  const { startDay, endDay } = startAndEndOfMonth(currentMonth)

  const emptyPayload: PendingDuesPayload = {
    monthKey: currentMonth,
    today,
    dues: [],
    kpis: {
      totalPending: 0,
      customersWithDues: 0,
      oldestDueAge: 0,
      collectedThisMonth: 0,
      collectionRate: 100,
      totalBilledMonth: 0,
    },
    ageingDistribution: calculateAgeingDistribution([]),
    areas: [],
  }

  try {
    // 1. Fetch active customers
    const allCustomers = await db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        area: customers.area,
        city: customers.city,
        language: customers.language,
        initialOpeningBalance: customers.openingBalance,
      })
      .from(customers)
      .where(eq(customers.isActive, true))
      .orderBy(asc(customers.name))

    if (allCustomers.length === 0) return emptyPayload

    // 2. Fetch existing monthly_khatas for current and previous month
    const currentKhatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.month, currentMonth))
    const currentKhataMap = new Map(currentKhatas.map((k) => [k.customerId, k]))

    const prevKhatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.month, previousMonth))
    const prevKhataMap = new Map(prevKhatas.map((k) => [k.customerId, k.closingBalance]))

    // 3. Fetch order sums in current month
    const orderSums = await db
      .select({
        customerId: orders.customerId,
        amount: orderItems.amount,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(gte(orders.date, startDay), lte(orders.date, endDay)))

    const customerBilledMap = new Map<string, number>()
    let totalBilledMonth = 0
    for (const item of orderSums) {
      const cur = customerBilledMap.get(item.customerId) || 0
      customerBilledMap.set(item.customerId, cur + item.amount)
      totalBilledMonth += item.amount
    }

    // 4. Fetch all payments in current month
    const allMonthPayments = await db
      .select({
        id: payments.id,
        customerId: payments.customerId,
        amount: payments.amount,
        mode: payments.mode,
        date: payments.date,
      })
      .from(payments)
      .where(eq(payments.khataMonth, currentMonth))
      .orderBy(desc(payments.date))

    const customerPaymentsMap = new Map<string, { totalPaid: number; advancePaid: number }>()
    let collectedThisMonth = 0

    for (const p of allMonthPayments) {
      const cur = customerPaymentsMap.get(p.customerId) || { totalPaid: 0, advancePaid: 0 }
      if (p.mode === "ADVANCE") {
        cur.advancePaid += p.amount
      } else {
        cur.totalPaid += p.amount
      }
      customerPaymentsMap.set(p.customerId, cur)
      collectedThisMonth += p.amount
    }

    // 5. Fetch latest payment for each customer (across all time)
    const allPayments = await db
      .select({
        customerId: payments.customerId,
        date: payments.date,
        amount: payments.amount,
        mode: payments.mode,
      })
      .from(payments)
      .orderBy(desc(payments.date))

    const latestPaymentMap = new Map<string, { date: string; amount: number; mode: string }>()
    const recentPaymentsMap = new Map<string, Array<{ date: string; amount: number; mode: string }>>()

    for (const p of allPayments) {
      if (!latestPaymentMap.has(p.customerId)) {
        latestPaymentMap.set(p.customerId, {
          date: p.date,
          amount: p.amount,
          mode: p.mode,
        })
      }
      const list = recentPaymentsMap.get(p.customerId) || []
      if (list.length < 5) {
        list.push({ date: p.date, amount: p.amount, mode: p.mode })
        recentPaymentsMap.set(p.customerId, list)
      }
    }

    // 6. Fetch latest reminder sent for each customer
    const reminders = await db
      .select({
        customerId: reminderLogs.customerId,
        channel: reminderLogs.channel,
        sentAt: reminderLogs.sentAt,
      })
      .from(reminderLogs)
      .orderBy(desc(reminderLogs.sentAt))

    const latestReminderMap = new Map<string, { sentAt: string; channel: "WHATSAPP" | "SMS" }>()
    for (const r of reminders) {
      if (!latestReminderMap.has(r.customerId)) {
        latestReminderMap.set(r.customerId, {
          sentAt: todayIST(r.sentAt),
          channel: r.channel,
        })
      }
    }

    // 7. Calculate dues for each customer
    const dueRows: CustomerDueRow[] = []
    const distinctAreas = new Set<string>()
    let totalOpeningMonth = 0
    const currentDayOfMonth = parseInt(today.slice(8, 10), 10)

    for (const cust of allCustomers) {
      if (cust.area) distinctAreas.add(cust.area)

      const existingSnap = currentKhataMap.get(cust.id)

      let openingBalance = cust.initialOpeningBalance
      if (prevKhataMap.has(cust.id)) {
        openingBalance = prevKhataMap.get(cust.id)!
      } else if (existingSnap) {
        openingBalance = existingSnap.openingBalance
      }

      totalOpeningMonth += openingBalance

      const totalBilled = customerBilledMap.get(cust.id) || 0
      const payInfo = customerPaymentsMap.get(cust.id) || { totalPaid: 0, advancePaid: 0 }
      const totalPaid = payInfo.totalPaid
      const advancePaid = payInfo.advancePaid

      const pendingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      // We only include customers who have positive pending dues
      if (pendingBalance <= 0) continue

      // Calculate days overdue
      const latestPay = latestPaymentMap.get(cust.id)
      let daysOverdue = 0

      if (openingBalance > 0) {
        // Debt carried from prior month: at least 30 days old + current day of month
        daysOverdue = 30 + currentDayOfMonth
      } else if (latestPay) {
        // Debt from current month: calendar days since last payment
        const dayDiff = Math.max(
          0,
          Math.round(
            (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${latestPay.date}T00:00:00Z`)) /
              86400000
          )
        )
        daysOverdue = Math.max(dayDiff, currentDayOfMonth)
      } else {
        // No payment yet this month: days elapsed this month
        daysOverdue = currentDayOfMonth
      }

      const ageingBucket = getAgeingBucket(daysOverdue)
      const riskLevel = getRiskLevel(pendingBalance, daysOverdue, DEFAULT_RISK_THRESHOLDS)
      const latestRem = latestReminderMap.get(cust.id)

      dueRows.push({
        customerId: cust.id,
        name: cust.name,
        phone: cust.phone,
        area: cust.area,
        city: cust.city,
        language: cust.language,
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
        pendingBalance,
        daysOverdue,
        ageingBucket,
        riskLevel,
        lastPaymentDate: latestPay?.date || null,
        lastPaymentAmount: latestPay?.amount || null,
        lastPaymentMode: latestPay?.mode || null,
        lastReminderSentAt: latestRem?.sentAt || null,
        lastReminderChannel: latestRem?.channel || null,
        recentPayments: recentPaymentsMap.get(cust.id) || [],
      })
    }

    // Sort by pendingBalance descending
    dueRows.sort((a, b) => b.pendingBalance - a.pendingBalance)

    // Aggregate KPIs
    const totalPending = dueRows.reduce((sum, d) => sum + d.pendingBalance, 0)
    const oldestDueAge = dueRows.reduce((max, d) => Math.max(max, d.daysOverdue), 0)
    const collectionRate = calculateCollectionRate(
      collectedThisMonth,
      totalBilledMonth + (totalOpeningMonth > 0 ? totalOpeningMonth : 0)
    )

    const ageingDistribution = calculateAgeingDistribution(dueRows)

    return {
      monthKey: currentMonth,
      today,
      dues: dueRows,
      kpis: {
        totalPending,
        customersWithDues: dueRows.length,
        oldestDueAge,
        collectedThisMonth,
        collectionRate,
        totalBilledMonth,
      },
      ageingDistribution,
      areas: Array.from(distinctAreas).sort(),
    }
  } catch (error) {
    console.error("[getPendingDuesData] Error:", error)
    return emptyPayload
  }
}
