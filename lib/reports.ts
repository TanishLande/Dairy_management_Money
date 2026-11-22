import { formatDisplayDate, todayIST, monthKeyIST, startAndEndOfMonth } from "./dates"
import { getPreviousMonthKey } from "./khata"

export type DateRangePreset =
  | "this_month"
  | "last_month"
  | "last_30_days"
  | "this_year"
  | "custom"

export interface DateRange {
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  preset: DateRangePreset
  label: string
}

/**
 * Calculates start and end dates for standard business date presets.
 */
export function resolveDateRange(
  preset: DateRangePreset,
  referenceDate: Date = new Date(),
  customStart?: string,
  customEnd?: string
): DateRange {
  if (preset === "custom" && customStart && customEnd) {
    return {
      startDate: customStart,
      endDate: customEnd,
      preset: "custom",
      label: `${formatDisplayDate(customStart)} - ${formatDisplayDate(customEnd)}`,
    }
  }

  const today = todayIST(referenceDate)
  const currentMonth = monthKeyIST(today)

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  const getMonthLabel = (mKey: string) => {
    const [y, m] = mKey.split("-")
    const name = monthNames[parseInt(m, 10) - 1] || mKey
    return `${name} ${y}`
  }

  switch (preset) {
    case "this_month": {
      const { startDay, endDay } = startAndEndOfMonth(currentMonth)
      return {
        startDate: startDay,
        endDate: endDay,
        preset: "this_month",
        label: getMonthLabel(currentMonth),
      }
    }
    case "last_month": {
      const prev = getPreviousMonthKey(currentMonth)
      const { startDay, endDay } = startAndEndOfMonth(prev)
      return {
        startDate: startDay,
        endDate: endDay,
        preset: "last_month",
        label: getMonthLabel(prev),
      }
    }
    case "last_30_days": {
      const [y, m, d] = today.split("-").map((v) => parseInt(v, 10))
      const startDay = new Date(Date.UTC(y, m - 1, d) - 29 * 86400000).toISOString().slice(0, 10)
      return {
        startDate: startDay,
        endDate: today,
        preset: "last_30_days",
        label: "Last 30 Days",
      }
    }
    case "this_year": {
      const year = today.slice(0, 4)
      return {
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
        preset: "this_year",
        label: `Year ${year}`,
      }
    }
    default: {
      const { startDay, endDay } = startAndEndOfMonth(currentMonth)
      return {
        startDate: startDay,
        endDate: endDay,
        preset: "this_month",
        label: getMonthLabel(currentMonth),
      }
    }
  }
}

/**
 * Calculates net profit and profit margin percentage.
 * Formula: Net Profit = Billed - Stock Purchased - Operating Expenses
 * Margin % = (Net Profit / Billed) * 100
 */
export function calculateProfitMetrics(
  billed: number,
  stockPurchased: number,
  expenses: number
): { netProfit: number; marginPercent: number } {
  const netProfit = billed - stockPurchased - expenses
  if (billed <= 0) {
    return { netProfit, marginPercent: 0 }
  }
  const marginPercent = Math.round((netProfit / billed) * 1000) / 10
  return { netProfit, marginPercent }
}

export interface PaymentModeSummaryItem {
  mode: string
  amount: number // in paise
  count: number
  percentage: number
}

/**
 * Aggregates payments by mode and calculates percentage share.
 */
export function calculatePaymentModeDistribution(
  paymentsList: { mode: string; amount: number }[]
): PaymentModeSummaryItem[] {
  let totalAmount = 0
  const modeMap = new Map<string, { amount: number; count: number }>()

  for (const p of paymentsList) {
    totalAmount += p.amount
    const existing = modeMap.get(p.mode) || { amount: 0, count: 0 }
    existing.amount += p.amount
    existing.count += 1
    modeMap.set(p.mode, existing)
  }

  const results: PaymentModeSummaryItem[] = []
  for (const [mode, val] of modeMap.entries()) {
    const percentage =
      totalAmount > 0 ? Math.round((val.amount / totalAmount) * 1000) / 10 : 0
    results.push({
      mode,
      amount: val.amount,
      count: val.count,
      percentage,
    })
  }

  return results.sort((a, b) => b.amount - a.amount)
}

function escapeCSV(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return ""
  const str = String(val)
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Generates CSV for Monthly Profit Overview report.
 */
export function generateMonthlyProfitCSV(
  rows: {
    period: string
    billed: number
    stockPurchased: number
    expenses: number
    netProfit: number
    marginPercent: number
  }[],
  totals: {
    billed: number
    stockPurchased: number
    expenses: number
    netProfit: number
    marginPercent: number
  }
): string {
  const headers = [
    "Period",
    "Billed Sales (Rs)",
    "Stock Purchased (Rs)",
    "Operating Expenses (Rs)",
    "Net Operating Profit (Rs)",
    "Profit Margin (%)",
  ]

  const lines = [headers.join(",")]

  for (const r of rows) {
    lines.push(
      [
        escapeCSV(r.period),
        (r.billed / 100).toFixed(2),
        (r.stockPurchased / 100).toFixed(2),
        (r.expenses / 100).toFixed(2),
        (r.netProfit / 100).toFixed(2),
        r.marginPercent.toFixed(1) + "%",
      ].join(",")
    )
  }

  // Totals row
  lines.push(
    [
      "TOTAL",
      (totals.billed / 100).toFixed(2),
      (totals.stockPurchased / 100).toFixed(2),
      (totals.expenses / 100).toFixed(2),
      (totals.netProfit / 100).toFixed(2),
      totals.marginPercent.toFixed(1) + "%",
    ].join(",")
  )

  return "\uFEFF" + lines.join("\r\n")
}

/**
 * Generates CSV for Product-wise Sales report.
 */
export function generateProductSalesCSV(
  rows: {
    productName: string
    unit: string
    quantitySold: number
    revenue: number
    averageRate: number
    percentageShare: number
  }[],
  totals: {
    quantitySold: number
    revenue: number
  }
): string {
  const headers = [
    "Product Name",
    "Unit",
    "Quantity Sold",
    "Average Rate (Rs)",
    "Total Revenue (Rs)",
    "Share of Sales (%)",
  ]

  const lines = [headers.join(",")]

  for (const r of rows) {
    lines.push(
      [
        escapeCSV(r.productName),
        escapeCSV(r.unit),
        r.quantitySold.toFixed(3),
        (r.averageRate / 100).toFixed(2),
        (r.revenue / 100).toFixed(2),
        r.percentageShare.toFixed(1) + "%",
      ].join(",")
    )
  }

  // Totals row
  lines.push(
    [
      "TOTAL",
      "-",
      totals.quantitySold.toFixed(3),
      "-",
      (totals.revenue / 100).toFixed(2),
      "100.0%",
    ].join(",")
  )

  return "\uFEFF" + lines.join("\r\n")
}

/**
 * Generates CSV for Customer-wise Sales & Payments report.
 */
export function generateCustomerSalesCSV(
  rows: {
    customerName: string
    phone: string
    area: string | null
    orderCount: number
    totalBilled: number
    totalPaid: number
    netBalance: number
  }[],
  totals: {
    totalBilled: number
    totalPaid: number
    netBalance: number
  }
): string {
  const headers = [
    "Customer Name",
    "Phone Number",
    "Delivery Area",
    "Orders Count",
    "Total Billed (Rs)",
    "Total Payments (Rs)",
    "Net Balance (Rs)",
  ]

  const lines = [headers.join(",")]

  for (const r of rows) {
    lines.push(
      [
        escapeCSV(r.customerName),
        escapeCSV(r.phone),
        escapeCSV(r.area || "General"),
        r.orderCount,
        (r.totalBilled / 100).toFixed(2),
        (r.totalPaid / 100).toFixed(2),
        (r.netBalance / 100).toFixed(2),
      ].join(",")
    )
  }

  // Totals row
  lines.push(
    [
      "TOTAL",
      "-",
      "-",
      rows.reduce((sum, r) => sum + r.orderCount, 0),
      (totals.totalBilled / 100).toFixed(2),
      (totals.totalPaid / 100).toFixed(2),
      (totals.netBalance / 100).toFixed(2),
    ].join(",")
  )

  return "\uFEFF" + lines.join("\r\n")
}

/**
 * Generates CSV for Payment Mode report.
 */
export function generatePaymentModeCSV(
  rows: PaymentModeSummaryItem[],
  totalAmount: number,
  totalCount: number
): string {
  const headers = [
    "Payment Mode",
    "Transactions Count",
    "Total Amount (Rs)",
    "Percentage Share (%)",
  ]

  const lines = [headers.join(",")]

  for (const r of rows) {
    lines.push(
      [
        escapeCSV(r.mode),
        r.count,
        (r.amount / 100).toFixed(2),
        r.percentage.toFixed(1) + "%",
      ].join(",")
    )
  }

  // Totals row
  lines.push(
    [
      "TOTAL",
      totalCount,
      (totalAmount / 100).toFixed(2),
      "100.0%",
    ].join(",")
  )

  return "\uFEFF" + lines.join("\r\n")
}
