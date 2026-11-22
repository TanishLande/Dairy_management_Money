import { db } from "@/db"
import {
  products,
  orders,
  orderItems,
  dailyLedgers,
  payments,
} from "@/db/schema"
import { eq, and, gte, lte, desc, asc, sql } from "drizzle-orm"
import { todayIST, monthKeyIST, startAndEndOfMonth } from "@/lib/dates"
import { subDays, format, parseISO } from "date-fns"
import { getPendingDuesData } from "./dues"
import { calculatePaymentModeDistribution, type PaymentModeSummaryItem } from "@/lib/reports"

export interface DashboardPayload {
  today: {
    date: string
    ordersCount: number
    billed: number // in paise
    stockPurchased: number // in paise
    cashReceived: number // in paise
    upiReceived: number // in paise
    cardReceived: number // in paise
    totalReceived: number // in paise
    hasLedgerEntry: boolean
  }
  thisMonth: {
    monthKey: string
    billed: number // in paise
    collected: number // in paise
    pending: number // in paise
    collectionRate: number // percentage e.g. 84.5
    customersWithDuesCount: number
  }
  charts: {
    dailyBillingTrend: {
      date: string
      displayDate: string
      billed: number // in paise
      ordersCount: number
    }[]
    paymentModeSplit: PaymentModeSummaryItem[]
    topProducts: {
      id: string
      name: string
      unit: string
      quantitySold: number
      revenue: number // in paise
      percentageShare: number
    }[]
    topPendingCustomers: {
      id: string
      name: string
      phone: string
      area: string | null
      pendingAmount: number // in paise
      daysOverdue: number
    }[]
  }
}

export async function getDashboardData(): Promise<DashboardPayload> {
  const today = todayIST()
  const currentMonth = monthKeyIST(today)
  const { startDay, endDay } = startAndEndOfMonth(currentMonth)
  const trendStartDate = format(subDays(parseISO(today), 13), "yyyy-MM-dd") // last 14 days

  const defaultPayload: DashboardPayload = {
    today: {
      date: today,
      ordersCount: 0,
      billed: 0,
      stockPurchased: 0,
      cashReceived: 0,
      upiReceived: 0,
      cardReceived: 0,
      totalReceived: 0,
      hasLedgerEntry: false,
    },
    thisMonth: {
      monthKey: currentMonth,
      billed: 0,
      collected: 0,
      pending: 0,
      collectionRate: 100,
      customersWithDuesCount: 0,
    },
    charts: {
      dailyBillingTrend: [],
      paymentModeSplit: [],
      topProducts: [],
      topPendingCustomers: [],
    },
  }

  try {
    // 1. TODAY'S METRICS: orders count and billed amount (using aggregated query)
    const todayOrdersAggregate = await db
      .select({
        ordersCount: sql<number>`count(distinct ${orders.id})`,
        billed: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
      })
      .from(orders)
      .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(eq(orders.date, today))

    const todayOrderData = todayOrdersAggregate[0] || { ordersCount: 0, billed: 0 }

    // Today's Daily Ledger
    const todayLedgerRows = await db
      .select()
      .from(dailyLedgers)
      .where(eq(dailyLedgers.date, today))
      .limit(1)

    const todayLedger = todayLedgerRows[0]
    const cashReceived = todayLedger?.cashReceived || 0
    const upiReceived = todayLedger?.upiReceived || 0
    const cardReceived = todayLedger?.cardReceived || 0
    const totalReceived = cashReceived + upiReceived + cardReceived

    // 2. THIS MONTH'S METRICS: total billed
    const monthOrdersAggregate = await db
      .select({
        billed: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
      })
      .from(orders)
      .innerJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(and(gte(orders.date, startDay), lte(orders.date, endDay)))

    const monthBilled = Number(monthOrdersAggregate[0]?.billed || 0)

    // Payments collected in this month
    const monthPaymentsAggregate = await db
      .select({
        collected: sql<number>`coalesce(sum(${payments.amount}), 0)`,
      })
      .from(payments)
      .where(
        and(
          gte(payments.date, startDay),
          lte(payments.date, endDay)
        )
      )

    const monthCollected = Number(monthPaymentsAggregate[0]?.collected || 0)

    // Pending dues & KPIs from dues query
    const pendingDuesData = await getPendingDuesData()
    const totalPending = pendingDuesData.kpis.totalPending
    const customersWithDuesCount = pendingDuesData.kpis.customersWithDues

    // Collection %: if monthBilled > 0, calculate percentage, else 100%
    const collectionRate =
      monthBilled > 0
        ? Math.min(100, Math.round((monthCollected / monthBilled) * 1000) / 10)
        : 100

    // 3. CHARTS DATA:
    // a. Daily Billing Trend (last 14 days)
    const trendAggregates = await db
      .select({
        date: orders.date,
        billed: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
        ordersCount: sql<number>`count(distinct ${orders.id})`,
      })
      .from(orders)
      .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(and(gte(orders.date, trendStartDate), lte(orders.date, today)))
      .groupBy(orders.date)
      .orderBy(asc(orders.date))

    const trendMap = new Map(trendAggregates.map((t) => [t.date, t]))
    const dailyBillingTrend: DashboardPayload["charts"]["dailyBillingTrend"] = []

    // Populate all 14 days continuous sequence
    for (let i = 13; i >= 0; i--) {
      const d = format(subDays(parseISO(today), i), "yyyy-MM-dd")
      const found = trendMap.get(d)
      dailyBillingTrend.push({
        date: d,
        displayDate: format(parseISO(d), "dd MMM"),
        billed: Number(found?.billed || 0),
        ordersCount: Number(found?.ordersCount || 0),
      })
    }

    // b. Payment Mode Split (from payments in current month, fallback to daily ledger if empty)
    const paymentModeRows = await db
      .select({
        mode: payments.mode,
        amount: sql<number>`coalesce(sum(${payments.amount}), 0)`,
      })
      .from(payments)
      .where(and(gte(payments.date, startDay), lte(payments.date, endDay)))
      .groupBy(payments.mode)

    let paymentModeSplit: PaymentModeSummaryItem[] = []
    if (paymentModeRows.length > 0) {
      paymentModeSplit = calculatePaymentModeDistribution(
        paymentModeRows.map((r) => ({ mode: r.mode, amount: Number(r.amount) }))
      )
    } else {
      // Fallback from monthly ledger totals
      const ledgerTotals = await db
        .select({
          cash: sql<number>`coalesce(sum(${dailyLedgers.cashReceived}), 0)`,
          upi: sql<number>`coalesce(sum(${dailyLedgers.upiReceived}), 0)`,
          card: sql<number>`coalesce(sum(${dailyLedgers.cardReceived}), 0)`,
        })
        .from(dailyLedgers)
        .where(and(gte(dailyLedgers.date, startDay), lte(dailyLedgers.date, endDay)))

      const ledger = ledgerTotals[0]
      const items: { mode: string; amount: number }[] = []
      if (ledger) {
        if (Number(ledger.cash) > 0) items.push({ mode: "CASH", amount: Number(ledger.cash) })
        if (Number(ledger.upi) > 0) items.push({ mode: "UPI", amount: Number(ledger.upi) })
        if (Number(ledger.card) > 0) items.push({ mode: "CARD", amount: Number(ledger.card) })
      }
      paymentModeSplit = calculatePaymentModeDistribution(items)
    }

    // c. Top 5 Products by Revenue (current month)
    const topProductRows = await db
      .select({
        id: products.id,
        name: products.name,
        unit: products.unit,
        quantitySold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
        revenue: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(and(gte(orders.date, startDay), lte(orders.date, endDay)))
      .groupBy(products.id, products.name, products.unit)
      .orderBy(desc(sql`sum(${orderItems.amount})`))
      .limit(5)

    const topProducts = topProductRows.map((p) => {
      const revenue = Number(p.revenue)
      const percentageShare =
        monthBilled > 0 ? Math.round((revenue / monthBilled) * 1000) / 10 : 0
      return {
        id: p.id,
        name: p.name,
        unit: p.unit,
        quantitySold: Number(p.quantitySold),
        revenue,
        percentageShare,
      }
    })

    // d. Top Pending Customers (top 5 from dues)
    const topPendingCustomers = pendingDuesData.dues
      .filter((d) => d.pendingBalance > 0)
      .sort((a, b) => b.pendingBalance - a.pendingBalance)
      .slice(0, 5)
      .map((d) => ({
        id: d.customerId,
        name: d.name,
        phone: d.phone,
        area: d.area,
        pendingAmount: d.pendingBalance,
        daysOverdue: d.daysOverdue,
      }))

    return {
      today: {
        date: today,
        ordersCount: Number(todayOrderData.ordersCount || 0),
        billed: Number(todayOrderData.billed || 0),
        stockPurchased: todayLedger?.stockPurchased || 0,
        cashReceived,
        upiReceived,
        cardReceived,
        totalReceived,
        hasLedgerEntry: !!todayLedger,
      },
      thisMonth: {
        monthKey: currentMonth,
        billed: monthBilled,
        collected: monthCollected,
        pending: totalPending,
        collectionRate,
        customersWithDuesCount,
      },
      charts: {
        dailyBillingTrend,
        paymentModeSplit,
        topProducts,
        topPendingCustomers,
      },
    }
  } catch (err) {
    console.error("[getDashboardData] Database query error:", err)
    return defaultPayload
  }
}
