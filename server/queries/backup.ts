import { db } from "@/db"
import {
  customers,
  products,
  customerRates,
  orders,
  orderItems,
  dailyLedgers,
  monthlyKhatas,
  payments,
  reminderLogs,
  settings,
  auditLogs,
} from "@/db/schema"
import { asc } from "drizzle-orm"

export interface FullBackupPayload {
  version: string
  exportedAt: string
  tables: {
    customers: unknown[]
    products: unknown[]
    customerRates: unknown[]
    orders: unknown[]
    orderItems: unknown[]
    dailyLedgers: unknown[]
    monthlyKhatas: unknown[]
    payments: unknown[]
    reminderLogs: unknown[]
    settings: unknown[]
    auditLogs: unknown[]
  }
}

/**
 * Fetches all records from every application table for complete backup.
 */
export async function getFullBackupData(): Promise<FullBackupPayload> {
  const [
    allCustomers,
    allProducts,
    allCustomerRates,
    allOrders,
    allOrderItems,
    allDailyLedgers,
    allMonthlyKhatas,
    allPayments,
    allReminderLogs,
    allSettings,
    allAuditLogs,
  ] = await Promise.all([
    db.select().from(customers).orderBy(asc(customers.createdAt)),
    db.select().from(products).orderBy(asc(products.sortOrder)),
    db.select().from(customerRates),
    db.select().from(orders).orderBy(asc(orders.date)),
    db.select().from(orderItems),
    db.select().from(dailyLedgers).orderBy(asc(dailyLedgers.date)),
    db.select().from(monthlyKhatas).orderBy(asc(monthlyKhatas.month)),
    db.select().from(payments).orderBy(asc(payments.date)),
    db.select().from(reminderLogs).orderBy(asc(reminderLogs.sentAt)),
    db.select().from(settings),
    db.select().from(auditLogs).orderBy(asc(auditLogs.createdAt)),
  ])

  return {
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    tables: {
      customers: allCustomers,
      products: allProducts,
      customerRates: allCustomerRates,
      orders: allOrders,
      orderItems: allOrderItems,
      dailyLedgers: allDailyLedgers,
      monthlyKhatas: allMonthlyKhatas,
      payments: allPayments,
      reminderLogs: allReminderLogs,
      settings: allSettings,
      auditLogs: allAuditLogs,
    },
  }
}

function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return ""
  if (val instanceof Date) return val.toISOString()
  if (typeof val === "object") return `"${JSON.stringify(val).replace(/"/g, '""')}"`
  const str = String(val)
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function convertTableToCSV(records: Array<Record<string, unknown>>): string {
  if (!records || records.length === 0) return ""
  const headers = Object.keys(records[0])
  const lines = [headers.join(",")]

  for (const row of records) {
    const values = headers.map((h) => escapeCSV(row[h]))
    lines.push(values.join(","))
  }

  return "\uFEFF" + lines.join("\r\n")
}
