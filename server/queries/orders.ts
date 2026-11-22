import { db } from "@/db"
import {
  customers,
  products,
  customerRates,
  orders,
  orderItems,
  monthlyKhatas,
} from "@/db/schema"
import { eq, and, asc } from "drizzle-orm"
import { monthKeyIST } from "@/lib/dates"
import { subDays, parseISO, format } from "date-fns"

export interface DailyOrderProduct {
  id: string
  name: string
  unit: "LITRE" | "KG" | "PIECE" | "PACKET"
  defaultRate: number // in paise
  sortOrder: number
}

export interface DailyOrderCustomer {
  id: string
  name: string
  phone: string
  area: string | null
  city: string | null
  specialRates: Record<string, number> // productId -> specialRate in paise
}

export interface DailyOrdersPayload {
  date: string
  products: DailyOrderProduct[]
  customers: DailyOrderCustomer[]
  existingQuantities: Record<string, number> // `${customerId}:${productId}` -> quantity (number)
  isMonthClosed: boolean
}

export async function getDailyOrdersData(dateString: string): Promise<DailyOrdersPayload> {
  try {
    const monthKey = monthKeyIST(dateString)

    // Check if any khata in this month is CLOSED
    const closedKhata = await db
      .select({ id: monthlyKhatas.id })
      .from(monthlyKhatas)
      .where(
        and(
          eq(monthlyKhatas.month, monthKey),
          eq(monthlyKhatas.status, "CLOSED")
        )
      )
      .limit(1)

    const isMonthClosed = closedKhata.length > 0

    // Fetch active products
    const activeProducts = await db
      .select({
        id: products.id,
        name: products.name,
        unit: products.unit,
        defaultRate: products.defaultRate,
        sortOrder: products.sortOrder,
      })
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(asc(products.sortOrder), asc(products.name))

    // Fetch active customers
    const activeCustomers = await db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        area: customers.area,
        city: customers.city,
      })
      .from(customers)
      .where(eq(customers.isActive, true))
      .orderBy(asc(customers.name))

    // Fetch special rates for all customers
    const allSpecialRates = await db.select().from(customerRates)
    const customerRatesMap: Record<string, Record<string, number>> = {}

    for (const r of allSpecialRates) {
      if (!customerRatesMap[r.customerId]) {
        customerRatesMap[r.customerId] = {}
      }
      customerRatesMap[r.customerId][r.productId] = r.specialRate
    }

    const customerList: DailyOrderCustomer[] = activeCustomers.map((c) => ({
      ...c,
      specialRates: customerRatesMap[c.id] || {},
    }))

    // Fetch existing order items for this day in a single efficient query (no N+1)
    const existingQuantities: Record<string, number> = {}

    const dayItems = await db
      .select({
        customerId: orders.customerId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(eq(orders.date, dateString))

    for (const item of dayItems) {
      const key = `${item.customerId}:${item.productId}`
      existingQuantities[key] = parseFloat(item.quantity)
    }

    return {
      date: dateString,
      products: activeProducts,
      customers: customerList,
      existingQuantities,
      isMonthClosed,
    }
  } catch (error) {
    console.error("[getDailyOrdersData] Error:", error)
    return {
      date: dateString,
      products: [],
      customers: [],
      existingQuantities: {},
      isMonthClosed: false,
    }
  }
}

export async function getYesterdayOrders(currentDateString: string): Promise<Record<string, number>> {
  try {
    const currentDate = parseISO(currentDateString)
    const yesterdayString = format(subDays(currentDate, 1), "yyyy-MM-dd")

    // Fetch yesterday's items with customerId in a single join query (no N+1)
    const yesterdayItems = await db
      .select({
        customerId: orders.customerId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(eq(orders.date, yesterdayString))

    const quantities: Record<string, number> = {}
    for (const item of yesterdayItems) {
      const key = `${item.customerId}:${item.productId}`
      quantities[key] = parseFloat(item.quantity)
    }

    return quantities
  } catch (error) {
    console.error("[getYesterdayOrders] Error:", error)
    return {}
  }
}
