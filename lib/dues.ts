import { paiseToRupees } from "./money"

export type AgeingBucket = "0-15" | "16-30" | "31-60" | "60+"

export interface AgeingBucketSummary {
  bucket: AgeingBucket
  label: string
  count: number
  totalPending: number // in paise
  percentage: number
}

export interface RiskThresholds {
  highAmountPaise: number // e.g. 1000000 (₹10,000)
  longOverdueDays: number // e.g. 30 days
}

export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  highAmountPaise: 1000000, // ₹10,000
  longOverdueDays: 30, // 30 days
}

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"

/**
 * Determines which ageing bucket a number of overdue days falls into.
 */
export function getAgeingBucket(days: number): AgeingBucket {
  if (days <= 15) return "0-15"
  if (days <= 30) return "16-30"
  if (days <= 60) return "31-60"
  return "60+"
}

/**
 * Evaluates risk level based on overdue duration and debt magnitude.
 */
export function getRiskLevel(
  pendingPaise: number,
  daysOverdue: number,
  thresholds: RiskThresholds = DEFAULT_RISK_THRESHOLDS
): RiskLevel {
  const isHighAmount = pendingPaise >= thresholds.highAmountPaise
  const isLongOverdue = daysOverdue >= thresholds.longOverdueDays

  if (isHighAmount && isLongOverdue) return "CRITICAL"
  if (isHighAmount || isLongOverdue) return "HIGH"
  if (daysOverdue > 15 || pendingPaise >= thresholds.highAmountPaise / 2) return "MEDIUM"
  return "LOW"
}

/**
 * Calculates collection rate %: (totalCollected / totalBilledPlusOpening) * 100.
 */
export function calculateCollectionRate(
  totalCollected: number,
  totalBilledPlusOpening: number
): number {
  if (totalBilledPlusOpening <= 0) return 100
  const rate = (totalCollected / totalBilledPlusOpening) * 100
  return Math.min(Math.max(Math.round(rate * 10) / 10, 0), 100)
}

/**
 * Summarizes customer pending dues into the 4 standard ageing buckets.
 */
export function calculateAgeingDistribution(
  customers: Array<{ pendingBalance: number; daysOverdue: number }>
): AgeingBucketSummary[] {
  const buckets: Record<AgeingBucket, { count: number; totalPending: number; label: string }> = {
    "0-15": { count: 0, totalPending: 0, label: "0-15 Days (Current)" },
    "16-30": { count: 0, totalPending: 0, label: "16-30 Days (Due)" },
    "31-60": { count: 0, totalPending: 0, label: "31-60 Days (Overdue)" },
    "60+": { count: 0, totalPending: 0, label: "60+ Days (Critical)" },
  }

  let grandTotalPending = 0

  for (const c of customers) {
    if (c.pendingBalance > 0) {
      const b = getAgeingBucket(c.daysOverdue)
      buckets[b].count++
      buckets[b].totalPending += c.pendingBalance
      grandTotalPending += c.pendingBalance
    }
  }

  const order: AgeingBucket[] = ["0-15", "16-30", "31-60", "60+"]
  return order.map((b) => {
    const item = buckets[b]
    const percentage = grandTotalPending > 0
      ? Math.round((item.totalPending / grandTotalPending) * 1000) / 10
      : 0

    return {
      bucket: b,
      label: item.label,
      count: item.count,
      totalPending: item.totalPending,
      percentage,
    }
  })
}

export interface CustomerDueRow {
  customerId: string
  name: string
  phone: string
  area: string | null
  city: string | null
  language: "en" | "hi" | "mr"
  openingBalance: number // paise
  totalBilled: number // paise
  advancePaid: number // paise
  totalPaid: number // paise
  pendingBalance: number // paise
  daysOverdue: number
  ageingBucket: AgeingBucket
  riskLevel: RiskLevel
  lastPaymentDate: string | null // YYYY-MM-DD
  lastPaymentAmount: number | null // paise
  lastPaymentMode: string | null
  lastReminderSentAt: string | null
  lastReminderChannel: "WHATSAPP" | "SMS" | null
  recentPayments: Array<{
    date: string
    amount: number
    mode: string
  }>
}

/**
 * Builds CSV string for pending dues export.
 */
export function generatePendingDuesCSV(dues: CustomerDueRow[]): string {
  const headers = [
    "Customer Name",
    "Mobile Phone",
    "Area",
    "City",
    "Opening Balance (INR)",
    "Billed This Month (INR)",
    "Payments Received (INR)",
    "Pending Balance (INR)",
    "Days Overdue",
    "Ageing Bucket",
    "Risk Level",
    "Last Payment Date",
    "Last Reminder Sent",
  ]

  const escapeCSV = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '""'
    const str = String(val).replace(/"/g, '""')
    return `"${str}"`
  }

  const rows: string[] = []
  rows.push(headers.map(escapeCSV).join(","))

  let totalPending = 0
  let totalBilled = 0
  let totalPaid = 0

  for (const row of dues) {
    totalPending += row.pendingBalance
    totalBilled += row.totalBilled
    totalPaid += row.totalPaid

    rows.push([
      escapeCSV(row.name),
      escapeCSV(row.phone),
      escapeCSV(row.area || ""),
      escapeCSV(row.city || ""),
      escapeCSV(paiseToRupees(row.openingBalance).toFixed(2)),
      escapeCSV(paiseToRupees(row.totalBilled).toFixed(2)),
      escapeCSV(paiseToRupees(row.totalPaid).toFixed(2)),
      escapeCSV(paiseToRupees(row.pendingBalance).toFixed(2)),
      escapeCSV(row.daysOverdue),
      escapeCSV(row.ageingBucket),
      escapeCSV(row.riskLevel),
      escapeCSV(row.lastPaymentDate || "No payments"),
      escapeCSV(row.lastReminderSentAt || "None"),
    ].join(","))
  }

  // Totals Row
  rows.push([
    escapeCSV("TOTALS"),
    escapeCSV(`${dues.length} customers`),
    escapeCSV(""),
    escapeCSV(""),
    escapeCSV(""),
    escapeCSV(paiseToRupees(totalBilled).toFixed(2)),
    escapeCSV(paiseToRupees(totalPaid).toFixed(2)),
    escapeCSV(paiseToRupees(totalPending).toFixed(2)),
    escapeCSV(""),
    escapeCSV(""),
    escapeCSV(""),
    escapeCSV(""),
    escapeCSV(""),
  ].join(","))

  return "\uFEFF" + rows.join("\r\n")
}
