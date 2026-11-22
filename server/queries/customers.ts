import { db } from "@/db"
import {
  customers,
  customerRates,
  products,
  orders,
  orderItems,
  monthlyKhatas,
  payments,
  reminderLogs,
} from "@/db/schema"
import { eq, desc, asc, and, or, ilike } from "drizzle-orm"
import { monthKeyIST } from "@/lib/dates"

export interface CustomerWithBalance {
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
  notes: string | null
  language: "en" | "hi" | "mr"
  isActive: boolean
  openingBalance: number // in paise
  pendingBalance: number // in paise
  billedThisMonth: number // in paise
  paidThisMonth: number // in paise
  createdAt: Date
  updatedAt: Date
}

export async function getCustomers(filters?: {
  search?: string
  status?: "all" | "active" | "inactive"
}): Promise<CustomerWithBalance[]> {
  try {
    const currentMonth = monthKeyIST()

    // Build conditions
    const conditions = []

    if (filters?.status === "active") {
      conditions.push(eq(customers.isActive, true))
    } else if (filters?.status === "inactive") {
      conditions.push(eq(customers.isActive, false))
    }

    if (filters?.search && filters.search.trim() !== "") {
      const q = `%${filters.search.trim()}%`
      conditions.push(
        or(
          ilike(customers.name, q),
          ilike(customers.phone, q),
          ilike(customers.area, q),
          ilike(customers.city, q)
        )
      )
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    const customerList = await db
      .select()
      .from(customers)
      .where(whereClause)
      .orderBy(asc(customers.name))

    if (customerList.length === 0) {
      return []
    }

    // Fetch payments and khatas to compute balances
    const allKhatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.month, currentMonth))

    const khataMap = new Map(allKhatas.map((k) => [k.customerId, k]))

    // For customers without an explicit khata row yet, compute from opening balance
    return customerList.map((c) => {
      const khata = khataMap.get(c.id)
      const billedThisMonth = khata?.totalBilled ?? 0
      const paidThisMonth = khata?.totalPaid ?? 0
      const pendingBalance = khata
        ? khata.closingBalance
        : c.openingBalance

      return {
        ...c,
        billedThisMonth,
        paidThisMonth,
        pendingBalance,
      }
    })
  } catch (error) {
    console.error("[getCustomers] Query failed:", error)
    return []
  }
}

export interface CustomerDetail {
  customer: CustomerWithBalance
  specialRates: Array<{
    productId: string
    productName: string
    unit: string
    defaultRate: number // paise
    specialRate: number | null // paise
  }>
  orders: Array<{
    id: string
    date: string
    itemsCount: number
    totalAmount: number // paise
    items: Array<{
      id: string
      productName: string
      quantity: string
      unit: string
      rateAtTime: number
      amount: number
    }>
  }>
  khatas: Array<{
    id: string
    month: string
    openingBalance: number
    totalBilled: number
    advancePaid: number
    totalPaid: number
    closingBalance: number
    status: "OPEN" | "CLOSED" | "SETTLED"
    closedAt: Date | null
  }>
  payments: Array<{
    id: string
    date: string
    khataMonth: string | null
    amount: number
    mode: "CASH" | "UPI" | "CARD" | "BANK" | "ADVANCE"
    reference: string | null
    notes: string | null
  }>
  reminders: Array<{
    id: string
    month: string
    channel: "WHATSAPP" | "SMS"
    message: string
    amountDue: number
    status: "SENT" | "FAILED" | "OPENED"
    sentAt: Date
  }>
}

export async function getCustomerById(id: string): Promise<CustomerDetail | null> {
  try {
    const currentMonth = monthKeyIST()

    const customerRes = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1)

    if (customerRes.length === 0) {
      return null
    }

    const customer = customerRes[0]

    // Fetch special rates & all active products
    const allProducts = await db
      .select()
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(asc(products.sortOrder), asc(products.name))

    const rates = await db
      .select()
      .from(customerRates)
      .where(eq(customerRates.customerId, id))

    const rateMap = new Map(rates.map((r) => [r.productId, r.specialRate]))

    const specialRates = allProducts.map((p) => ({
      productId: p.id,
      productName: p.name,
      unit: p.unit,
      defaultRate: p.defaultRate,
      specialRate: rateMap.get(p.id) ?? null,
    }))

    // Fetch orders & items
    const customerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.customerId, id))
      .orderBy(desc(orders.date))
      .limit(30)

    const orderList = []
    for (const order of customerOrders) {
      const items = await db
        .select({
          id: orderItems.id,
          productId: orderItems.productId,
          productName: products.name,
          unit: products.unit,
          quantity: orderItems.quantity,
          rateAtTime: orderItems.rateAtTime,
          amount: orderItems.amount,
        })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id))

      const totalAmount = items.reduce((sum, item) => sum + item.amount, 0)

      orderList.push({
        id: order.id,
        date: order.date,
        itemsCount: items.length,
        totalAmount,
        items,
      })
    }

    // Fetch khatas
    const khatas = await db
      .select()
      .from(monthlyKhatas)
      .where(eq(monthlyKhatas.customerId, id))
      .orderBy(desc(monthlyKhatas.month))

    // Fetch payments
    const customerPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.customerId, id))
      .orderBy(desc(payments.date))
      .limit(50)

    // Fetch reminders
    const reminders = await db
      .select()
      .from(reminderLogs)
      .where(eq(reminderLogs.customerId, id))
      .orderBy(desc(reminderLogs.sentAt))
      .limit(20)

    // Current month stats
    const currentKhata = khatas.find((k) => k.month === currentMonth)
    const billedThisMonth = currentKhata?.totalBilled ?? 0
    const paidThisMonth = currentKhata?.totalPaid ?? 0
    const pendingBalance = currentKhata
      ? currentKhata.closingBalance
      : customer.openingBalance

    return {
      customer: {
        ...customer,
        billedThisMonth,
        paidThisMonth,
        pendingBalance,
      },
      specialRates,
      orders: orderList,
      khatas,
      payments: customerPayments,
      reminders,
    }
  } catch (error) {
    console.error(`[getCustomerById] Failed for id ${id}:`, error)
    return null
  }
}
