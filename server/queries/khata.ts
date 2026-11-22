import { db } from "@/db"
import {
  customers,
  orders,
  orderItems,
  products,
  monthlyKhatas,
  payments,
  settings,
} from "@/db/schema"
import { eq, and, gte, lte, asc } from "drizzle-orm"
import { startAndEndOfMonth } from "@/lib/dates"
import {
  calculateClosingBalance,
  getKhataStatus,
  getPreviousMonthKey,
  calculateRunningBalances,
  calculateMonthSummary,
  type KhataStatus,
  type StatementItem,
  type StatementItemWithBalance,
  type MonthSummaryTotals,
} from "@/lib/khata"

export interface CustomerKhataRow {
  customerId: string
  name: string
  phone: string
  area: string | null
  city: string | null
  language: "en" | "hi" | "mr"
  openingBalance: number // in paise
  totalBilled: number // in paise
  advancePaid: number // in paise
  totalPaid: number // in paise
  closingBalance: number // in paise
  status: KhataStatus
}

export interface MonthKhataPayload {
  monthKey: string
  isMonthClosed: boolean
  closedAt: Date | null
  customers: CustomerKhataRow[]
  totals: MonthSummaryTotals
}

/**
 * Computes the complete monthly khata table for all active customers in monthKey.
 */
export async function getMonthKhataData(monthKey: string): Promise<MonthKhataPayload> {
  const previousMonth = getPreviousMonthKey(monthKey)
  const { startDay, endDay } = startAndEndOfMonth(monthKey)

  const emptyPayload: MonthKhataPayload = {
    monthKey,
    isMonthClosed: false,
    closedAt: null,
    customers: [],
    totals: calculateMonthSummary([]),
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

    if (allCustomers.length === 0) {
      return emptyPayload
    }

    // 2. Fetch existing monthly_khatas for this month
    const currentMonthKhatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.month, monthKey))

    const currentKhataMap = new Map(currentMonthKhatas.map((k) => [k.customerId, k]))

    // Check if month is closed
    const closedKhata = currentMonthKhatas.find((k) => k.status === "CLOSED")
    const isMonthClosed = Boolean(closedKhata)
    const closedAt = closedKhata?.closedAt || null

    // 3. Fetch previous month's closing balances (from monthly_khatas)
    const prevMonthKhatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.month, previousMonth))

    const prevKhataMap = new Map(prevMonthKhatas.map((k) => [k.customerId, k.closingBalance]))

    // 4. Fetch orders in this month range
    const customerBilledMap = new Map<string, number>()
    const orderSums = await db
      .select({
        customerId: orders.customerId,
        amount: orderItems.amount,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(gte(orders.date, startDay), lte(orders.date, endDay)))

    for (const item of orderSums) {
      const current = customerBilledMap.get(item.customerId) || 0
      customerBilledMap.set(item.customerId, current + item.amount)
    }

    // 5. Fetch payments in this month (or assigned to this khataMonth)
    const monthPayments = await db
      .select({
        customerId: payments.customerId,
        amount: payments.amount,
        mode: payments.mode,
      })
      .from(payments)
      .where(
        // Payment either explicitly tagged to khataMonth or occurred in this month date range
        eq(payments.khataMonth, monthKey)
      )

    const customerPaymentsMap = new Map<string, { totalPaid: number; advancePaid: number }>()

    for (const p of monthPayments) {
      const current = customerPaymentsMap.get(p.customerId) || { totalPaid: 0, advancePaid: 0 }
      if (p.mode === "ADVANCE") {
        current.advancePaid += p.amount
      } else {
        current.totalPaid += p.amount
      }
      customerPaymentsMap.set(p.customerId, current)
    }

    // 6. Build customer rows
    const customerRows: CustomerKhataRow[] = allCustomers.map((cust) => {
      const existingSnap = currentKhataMap.get(cust.id)

      // If month is closed and snapshot exists, use recorded snapshot figures
      if (isMonthClosed && existingSnap) {
        const status = getKhataStatus({
          openingBalance: existingSnap.openingBalance,
          totalBilled: existingSnap.totalBilled,
          advancePaid: existingSnap.advancePaid,
          totalPaid: existingSnap.totalPaid,
          closingBalance: existingSnap.closingBalance,
        })

        return {
          customerId: cust.id,
          name: cust.name,
          phone: cust.phone,
          area: cust.area,
          city: cust.city,
          language: cust.language,
          openingBalance: existingSnap.openingBalance,
          totalBilled: existingSnap.totalBilled,
          advancePaid: existingSnap.advancePaid,
          totalPaid: existingSnap.totalPaid,
          closingBalance: existingSnap.closingBalance,
          status,
        }
      }

      // If OPEN or no snapshot: compute live!
      // Opening balance = previous month's closing or initial account opening balance
      let openingBalance = cust.initialOpeningBalance
      if (prevKhataMap.has(cust.id)) {
        openingBalance = prevKhataMap.get(cust.id)!
      } else if (existingSnap) {
        // If snapshot has opening balance recorded
        openingBalance = existingSnap.openingBalance
      }

      const totalBilled = customerBilledMap.get(cust.id) || 0
      const paymentInfo = customerPaymentsMap.get(cust.id) || { totalPaid: 0, advancePaid: 0 }
      const totalPaid = paymentInfo.totalPaid
      const advancePaid = paymentInfo.advancePaid

      const closingBalance = calculateClosingBalance({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
      })

      const status = getKhataStatus({
        openingBalance,
        totalBilled,
        advancePaid,
        totalPaid,
        closingBalance,
      })

      return {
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
        closingBalance,
        status,
      }
    })

    const totals = calculateMonthSummary(customerRows)

    return {
      monthKey,
      isMonthClosed,
      closedAt,
      customers: customerRows,
      totals,
    }
  } catch (error) {
    console.error(`[getMonthKhataData] Error for ${monthKey}:`, error)
    return emptyPayload
  }
}

export interface CustomerKhataStatementPayload {
  customer: {
    id: string
    name: string
    phone: string
    alternatePhone: string | null
    email: string | null
    addressLine1: string | null
    addressLine2: string | null
    area: string | null
    city: string | null
    pincode: string | null
    language: "en" | "hi" | "mr"
  }
  dairySettings: {
    dairyName: string
    upiId: string | null
    phone: string | null
    address: string | null
  }
  monthKey: string
  isMonthClosed: boolean
  openingBalance: number
  totalBilled: number
  advancePaid: number
  totalPaid: number
  closingBalance: number
  status: KhataStatus
  statement: StatementItemWithBalance[]
  payments: Array<{
    id: string
    date: string
    amount: number
    mode: "CASH" | "UPI" | "CARD" | "BANK" | "ADVANCE"
    reference: string | null
    notes: string | null
  }>
}

/**
 * Fetches detailed month statement for a specific customer.
 */
export async function getCustomerKhataStatement(
  customerId: string,
  monthKey: string
): Promise<CustomerKhataStatementPayload | null> {
  const previousMonth = getPreviousMonthKey(monthKey)
  const { startDay, endDay } = startAndEndOfMonth(monthKey)

  try {
    // 1. Fetch customer
    const custRes = await db
      .select()
      .from(customers)
      .where(eq(customers.id, customerId))
      .limit(1)

    if (custRes.length === 0) return null
    const customer = custRes[0]

    // 2. Fetch dairy settings
    const settingsRes = await db.select().from(settings).limit(1)
    const dairySettings = settingsRes[0] || {
      dairyName: "DairyBook",
      upiId: null,
      phone: null,
      address: null,
    }

    // 3. Fetch khata row for this month
    const existingKhata = await db
      .select()
      .from(monthlyKhatas)
      .where(
        and(
          eq(monthlyKhatas.customerId, customerId),
          eq(monthlyKhatas.month, monthKey)
        )
      )
      .limit(1)

    const isMonthClosed = existingKhata.length > 0 && existingKhata[0].status === "CLOSED"

    // 4. Determine opening balance
    let openingBalance = customer.openingBalance
    const prevKhata = await db
      .select({ closingBalance: monthlyKhatas.closingBalance })
      .from(monthlyKhatas)
      .where(
        and(
          eq(monthlyKhatas.customerId, customerId),
          eq(monthlyKhatas.month, previousMonth)
        )
      )
      .limit(1)

    if (prevKhata.length > 0) {
      openingBalance = prevKhata[0].closingBalance
    } else if (existingKhata.length > 0) {
      openingBalance = existingKhata[0].openingBalance
    }

    // 5. Fetch daily orders & item descriptions
    const customerOrders = await db
      .select({
        id: orders.id,
        date: orders.date,
      })
      .from(orders)
      .where(
        and(
          eq(orders.customerId, customerId),
          gte(orders.date, startDay),
          lte(orders.date, endDay)
        )
      )
      .orderBy(asc(orders.date))

    const statementItems: StatementItem[] = []
    let totalBilled = 0

    for (const order of customerOrders) {
      const items = await db
        .select({
          productName: products.name,
          quantity: orderItems.quantity,
          unit: products.unit,
          rateAtTime: orderItems.rateAtTime,
          amount: orderItems.amount,
        })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id))

      const orderTotal = items.reduce((sum, it) => sum + it.amount, 0)
      totalBilled += orderTotal

      const desc = items
        .map((it) => `${parseFloat(it.quantity)} ${it.unit} ${it.productName}`)
        .join(", ")

      statementItems.push({
        id: `order-${order.id}`,
        date: order.date,
        type: "ORDER",
        description: desc || "Daily Dairy Delivery",
        debit: orderTotal,
        credit: 0,
      })
    }

    // 6. Fetch payments
    const customerPayments = await db
      .select({
        id: payments.id,
        date: payments.date,
        amount: payments.amount,
        mode: payments.mode,
        reference: payments.reference,
        notes: payments.notes,
      })
      .from(payments)
      .where(
        and(
          eq(payments.customerId, customerId),
          eq(payments.khataMonth, monthKey)
        )
      )
      .orderBy(asc(payments.date))

    let totalPaid = 0
    let advancePaid = 0

    for (const p of customerPayments) {
      if (p.mode === "ADVANCE") {
        advancePaid += p.amount
      } else {
        totalPaid += p.amount
      }

      const modeLabel = p.mode === "ADVANCE" ? "Advance Received" : `${p.mode} Payment`
      const desc = p.reference ? `${modeLabel} (Ref: ${p.reference})` : modeLabel

      statementItems.push({
        id: `pay-${p.id}`,
        date: p.date,
        type: "PAYMENT",
        description: desc,
        debit: 0,
        credit: p.amount,
      })
    }

    const closingBalance = calculateClosingBalance({
      openingBalance,
      totalBilled,
      advancePaid,
      totalPaid,
    })

    const status = getKhataStatus({
      openingBalance,
      totalBilled,
      advancePaid,
      totalPaid,
      closingBalance,
    })

    const statementWithBalance = calculateRunningBalances(openingBalance, statementItems)

    return {
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        alternatePhone: customer.alternatePhone,
        email: customer.email,
        addressLine1: customer.addressLine1,
        addressLine2: customer.addressLine2,
        area: customer.area,
        city: customer.city,
        pincode: customer.pincode,
        language: customer.language,
      },
      dairySettings: {
        dairyName: dairySettings.dairyName,
        upiId: dairySettings.upiId,
        phone: dairySettings.phone,
        address: dairySettings.address,
      },
      monthKey,
      isMonthClosed,
      openingBalance,
      totalBilled,
      advancePaid,
      totalPaid,
      closingBalance,
      status,
      statement: statementWithBalance,
      payments: customerPayments,
    }
  } catch (error) {
    console.error(`[getCustomerKhataStatement] Failed for ${customerId} in ${monthKey}:`, error)
    return null
  }
}
