import { db } from "@/db"
import {
  customers,
  products,
  orders,
  orderItems,
  dailyLedgers,
  payments,
} from "@/db/schema"
import { eq, and, gte, lte, desc, asc, sql } from "drizzle-orm"
import {
  calculateProfitMetrics,
  calculatePaymentModeDistribution,
  type PaymentModeSummaryItem,
} from "@/lib/reports"

export interface MonthlyProfitRow {
  period: string // YYYY-MM
  billed: number // paise
  stockPurchased: number // paise
  expenses: number // paise
  netProfit: number // paise
  marginPercent: number // e.g. 31.5%
}

export interface ProductSalesRow {
  productId: string
  productName: string
  unit: string
  quantitySold: number
  revenue: number // paise
  averageRate: number // paise
  percentageShare: number // percentage
  ordersCount: number
}

export interface CustomerSalesRow {
  customerId: string
  customerName: string
  phone: string
  area: string | null
  orderCount: number
  totalBilled: number // paise
  totalPaid: number // paise
  netBalance: number // paise (billed - paid in period)
}

export interface ReportsPayload {
  startDate: string
  endDate: string
  profitOverview: {
    rows: MonthlyProfitRow[]
    totals: {
      billed: number
      stockPurchased: number
      expenses: number
      netProfit: number
      marginPercent: number
    }
  }
  productSales: {
    rows: ProductSalesRow[]
    totals: {
      quantitySold: number
      revenue: number
    }
  }
  customerSales: {
    rows: CustomerSalesRow[]
    totals: {
      totalBilled: number
      totalPaid: number
      netBalance: number
    }
  }
  paymentModes: {
    rows: PaymentModeSummaryItem[]
    totalAmount: number
    totalCount: number
  }
}

export async function getReportsData(
  startDate: string,
  endDate: string
): Promise<ReportsPayload> {
  const defaultPayload: ReportsPayload = {
    startDate,
    endDate,
    profitOverview: {
      rows: [],
      totals: { billed: 0, stockPurchased: 0, expenses: 0, netProfit: 0, marginPercent: 0 },
    },
    productSales: {
      rows: [],
      totals: { quantitySold: 0, revenue: 0 },
    },
    customerSales: {
      rows: [],
      totals: { totalBilled: 0, totalPaid: 0, netBalance: 0 },
    },
    paymentModes: {
      rows: [],
      totalAmount: 0,
      totalCount: 0,
    },
  }

  try {
    // 1. PROFIT OVERVIEW (Grouped by Month)
    // a. Monthly Billed from Orders
    const monthlyBilledAggregates = await db
      .select({
        month: sql<string>`to_char(${orders.date}, 'YYYY-MM')`,
        billed: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
      })
      .from(orders)
      .innerJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(and(gte(orders.date, startDate), lte(orders.date, endDate)))
      .groupBy(sql`to_char(${orders.date}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${orders.date}, 'YYYY-MM')`)

    // b. Monthly Stock and Expenses from Daily Ledger
    const monthlyLedgerAggregates = await db
      .select({
        month: sql<string>`to_char(${dailyLedgers.date}, 'YYYY-MM')`,
        stockPurchased: sql<number>`coalesce(sum(${dailyLedgers.stockPurchased}), 0)`,
        expenses: sql<number>`coalesce(sum(${dailyLedgers.otherExpenses}), 0)`,
      })
      .from(dailyLedgers)
      .where(and(gte(dailyLedgers.date, startDate), lte(dailyLedgers.date, endDate)))
      .groupBy(sql`to_char(${dailyLedgers.date}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${dailyLedgers.date}, 'YYYY-MM')`)

    const monthsSet = new Set<string>()
    monthlyBilledAggregates.forEach((m) => monthsSet.add(m.month))
    monthlyLedgerAggregates.forEach((m) => monthsSet.add(m.month))

    const billedMap = new Map(monthlyBilledAggregates.map((m) => [m.month, Number(m.billed)]))
    const ledgerMap = new Map(
      monthlyLedgerAggregates.map((m) => [
        m.month,
        { stock: Number(m.stockPurchased), expenses: Number(m.expenses) },
      ])
    )

    const sortedMonths = Array.from(monthsSet).sort()
    const profitRows: MonthlyProfitRow[] = []
    let totalBilled = 0
    let totalStock = 0
    let totalExpenses = 0

    for (const m of sortedMonths) {
      const billed = billedMap.get(m) || 0
      const ledger = ledgerMap.get(m) || { stock: 0, expenses: 0 }
      const metrics = calculateProfitMetrics(billed, ledger.stock, ledger.expenses)

      profitRows.push({
        period: m,
        billed,
        stockPurchased: ledger.stock,
        expenses: ledger.expenses,
        netProfit: metrics.netProfit,
        marginPercent: metrics.marginPercent,
      })

      totalBilled += billed
      totalStock += ledger.stock
      totalExpenses += ledger.expenses
    }

    const overallProfitMetrics = calculateProfitMetrics(totalBilled, totalStock, totalExpenses)

    // 2. PRODUCT-WISE SALES
    const productSalesAggregates = await db
      .select({
        productId: products.id,
        productName: products.name,
        unit: products.unit,
        quantitySold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
        revenue: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
        ordersCount: sql<number>`count(distinct ${orders.id})`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(and(gte(orders.date, startDate), lte(orders.date, endDate)))
      .groupBy(products.id, products.name, products.unit)
      .orderBy(desc(sql`sum(${orderItems.amount})`))

    let totalProductQty = 0
    let totalProductRevenue = 0

    const productRows: ProductSalesRow[] = productSalesAggregates.map((p) => {
      const qty = Number(p.quantitySold)
      const rev = Number(p.revenue)
      totalProductQty += qty
      totalProductRevenue += rev
      const averageRate = qty > 0 ? Math.round(rev / qty) : 0
      return {
        productId: p.productId,
        productName: p.productName,
        unit: p.unit,
        quantitySold: qty,
        revenue: rev,
        averageRate,
        percentageShare: 0, // will calculate below
        ordersCount: Number(p.ordersCount),
      }
    })

    for (const p of productRows) {
      p.percentageShare =
        totalProductRevenue > 0
          ? Math.round((p.revenue / totalProductRevenue) * 1000) / 10
          : 0
    }

    // 3. CUSTOMER-WISE SALES & PAYMENTS
    // a. Customer orders in range
    const customerOrdersAggregates = await db
      .select({
        customerId: orders.customerId,
        totalBilled: sql<number>`coalesce(sum(${orderItems.amount}), 0)`,
        orderCount: sql<number>`count(distinct ${orders.id})`,
      })
      .from(orders)
      .innerJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(and(gte(orders.date, startDate), lte(orders.date, endDate)))
      .groupBy(orders.customerId)

    const customerOrderMap = new Map(
      customerOrdersAggregates.map((c) => [
        c.customerId,
        { totalBilled: Number(c.totalBilled), orderCount: Number(c.orderCount) },
      ])
    )

    // b. Customer payments in range
    const customerPaymentsAggregates = await db
      .select({
        customerId: payments.customerId,
        totalPaid: sql<number>`coalesce(sum(${payments.amount}), 0)`,
      })
      .from(payments)
      .where(and(gte(payments.date, startDate), lte(payments.date, endDate)))
      .groupBy(payments.customerId)

    const customerPaymentMap = new Map(
      customerPaymentsAggregates.map((c) => [c.customerId, Number(c.totalPaid)])
    )

    // c. Fetch all active and involved customers
    const involvedCustomerIds = Array.from(
      new Set([...customerOrderMap.keys(), ...customerPaymentMap.keys()])
    )

    const customerRows: CustomerSalesRow[] = []
    let totalCustomerBilled = 0
    let totalCustomerPaid = 0

    if (involvedCustomerIds.length > 0) {
      const customerRecords = await db
        .select({
          id: customers.id,
          name: customers.name,
          phone: customers.phone,
          area: customers.area,
        })
        .from(customers)
        .orderBy(asc(customers.name))

      for (const c of customerRecords) {
        const orderData = customerOrderMap.get(c.id)
        const paid = customerPaymentMap.get(c.id) || 0
        if (orderData || paid > 0) {
          const billed = orderData?.totalBilled || 0
          const count = orderData?.orderCount || 0
          const net = billed - paid

          totalCustomerBilled += billed
          totalCustomerPaid += paid

          customerRows.push({
            customerId: c.id,
            customerName: c.name,
            phone: c.phone,
            area: c.area,
            orderCount: count,
            totalBilled: billed,
            totalPaid: paid,
            netBalance: net,
          })
        }
      }
    }

    customerRows.sort((a, b) => b.totalBilled - a.totalBilled)

    // 4. PAYMENT-MODE REPORT
    const paymentModeRows = await db
      .select({
        mode: payments.mode,
        amount: sql<number>`coalesce(sum(${payments.amount}), 0)`,
      })
      .from(payments)
      .where(and(gte(payments.date, startDate), lte(payments.date, endDate)))
      .groupBy(payments.mode)

    let paymentDist: PaymentModeSummaryItem[] = []
    let totalPaymentsAmount = 0
    let totalPaymentsCount = 0

    if (paymentModeRows.length > 0) {
      paymentDist = calculatePaymentModeDistribution(
        paymentModeRows.map((r) => ({ mode: r.mode, amount: Number(r.amount) }))
      )
      totalPaymentsAmount = paymentDist.reduce((acc, r) => acc + r.amount, 0)
      totalPaymentsCount = paymentDist.reduce((acc, r) => acc + r.count, 0)
    } else {
      // Fallback from daily ledger in date range
      const ledgerTotals = await db
        .select({
          cash: sql<number>`coalesce(sum(${dailyLedgers.cashReceived}), 0)`,
          upi: sql<number>`coalesce(sum(${dailyLedgers.upiReceived}), 0)`,
          card: sql<number>`coalesce(sum(${dailyLedgers.cardReceived}), 0)`,
        })
        .from(dailyLedgers)
        .where(and(gte(dailyLedgers.date, startDate), lte(dailyLedgers.date, endDate)))

      const ledger = ledgerTotals[0]
      const items: { mode: string; amount: number }[] = []
      if (ledger) {
        if (Number(ledger.cash) > 0) items.push({ mode: "CASH", amount: Number(ledger.cash) })
        if (Number(ledger.upi) > 0) items.push({ mode: "UPI", amount: Number(ledger.upi) })
        if (Number(ledger.card) > 0) items.push({ mode: "CARD", amount: Number(ledger.card) })
      }
      paymentDist = calculatePaymentModeDistribution(items)
      totalPaymentsAmount = paymentDist.reduce((acc, r) => acc + r.amount, 0)
      totalPaymentsCount = paymentDist.reduce((acc, r) => acc + r.count, 0)
    }

    return {
      startDate,
      endDate,
      profitOverview: {
        rows: profitRows,
        totals: {
          billed: totalBilled,
          stockPurchased: totalStock,
          expenses: totalExpenses,
          netProfit: overallProfitMetrics.netProfit,
          marginPercent: overallProfitMetrics.marginPercent,
        },
      },
      productSales: {
        rows: productRows,
        totals: {
          quantitySold: totalProductQty,
          revenue: totalProductRevenue,
        },
      },
      customerSales: {
        rows: customerRows,
        totals: {
          totalBilled: totalCustomerBilled,
          totalPaid: totalCustomerPaid,
          netBalance: totalCustomerBilled - totalCustomerPaid,
        },
      },
      paymentModes: {
        rows: paymentDist,
        totalAmount: totalPaymentsAmount,
        totalCount: totalPaymentsCount,
      },
    }
  } catch (err) {
    console.error("[getReportsData] Query error:", err)
    return defaultPayload
  }
}
