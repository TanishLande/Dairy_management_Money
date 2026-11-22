import { formatINR } from "./money"
import { normalizePhone } from "./validations/common"

export type KhataStatus = "PAID" | "PARTIALLY_PAID" | "UNPAID" | "CREDIT"

export interface KhataBalanceParams {
  openingBalance: number // in paise
  totalBilled: number // in paise
  advancePaid: number // in paise
  totalPaid: number // in paise
}

/**
 * Calculates the closing balance for a customer's monthly khata.
 * Formula: closing = opening + billed - advance - payments.
 * If closing < 0, customer has an advance/credit with the dairy.
 * If closing > 0, customer has pending dues.
 */
export function calculateClosingBalance({
  openingBalance,
  totalBilled,
  advancePaid,
  totalPaid,
}: KhataBalanceParams): number {
  return openingBalance + totalBilled - advancePaid - totalPaid
}

/**
 * Determines the payment status chip for a customer's monthly khata.
 */
export function getKhataStatus({
  closingBalance,
  totalPaid,
  advancePaid,
}: {
  openingBalance: number
  totalBilled: number
  advancePaid: number
  totalPaid: number
  closingBalance: number
}): KhataStatus {
  if (closingBalance < 0) {
    return "CREDIT"
  }
  if (closingBalance === 0) {
    return "PAID"
  }
  const totalCredited = totalPaid + advancePaid
  if (totalCredited > 0) {
    return "PARTIALLY_PAID"
  }
  return "UNPAID"
}

/**
 * Returns the preceding month in "YYYY-MM" format.
 * Correctly handles year boundary rollover (e.g. 2027-01 -> 2026-12).
 */
export function getPreviousMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-")
  let year = parseInt(yearStr, 10)
  let month = parseInt(monthStr, 10) - 1

  if (month < 1) {
    month = 12
    year -= 1
  }

  return `${year}-${month.toString().padStart(2, "0")}`
}

/**
 * Returns the next month in "YYYY-MM" format.
 * Correctly handles year boundary rollover (e.g. 2026-12 -> 2027-01).
 */
export function getNextMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-")
  let year = parseInt(yearStr, 10)
  let month = parseInt(monthStr, 10) + 1

  if (month > 12) {
    month = 1
    year += 1
  }

  return `${year}-${month.toString().padStart(2, "0")}`
}

export interface StatementItem {
  id: string
  date: string // YYYY-MM-DD
  type: "ORDER" | "PAYMENT"
  description: string
  debit: number // Billed amount in paise
  credit: number // Payment amount in paise
}

export interface StatementItemWithBalance extends StatementItem {
  runningBalance: number // in paise
}

/**
 * Computes running balances for a chronological day-by-day statement.
 * Starts with openingBalance.
 * Orders add to balance (debit).
 * Payments subtract from balance (credit).
 */
export function calculateRunningBalances(
  openingBalance: number,
  items: StatementItem[]
): StatementItemWithBalance[] {
  // Sort chronologically by date ascending. If same date, ORDER comes before PAYMENT
  const sorted = [...items].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date)
    }
    if (a.type !== b.type) {
      return a.type === "ORDER" ? -1 : 1
    }
    return 0
  })

  let currentBalance = openingBalance
  return sorted.map((item) => {
    currentBalance = currentBalance + item.debit - item.credit
    return {
      ...item,
      runningBalance: currentBalance,
    }
  })
}

export interface CustomerMonthSummaryInput {
  openingBalance: number
  totalBilled: number
  advancePaid: number
  totalPaid: number
  closingBalance: number
  status: KhataStatus
}

export interface MonthSummaryTotals {
  totalOpening: number
  totalBilled: number
  totalAdvance: number
  totalPaid: number
  totalPending: number // Sum of all positive closing balances
  totalCredit: number // Sum of all negative closing balances (absolute value)
  netClosing: number // Net receivables (pending minus credit)
  countPaid: number
  countPartial: number
  countUnpaid: number
  countCredit: number
  totalCustomers: number
}

/**
 * Computes aggregate summary totals across all customers for a given month.
 */
export function calculateMonthSummary(
  customersKhata: CustomerMonthSummaryInput[]
): MonthSummaryTotals {
  const totals: MonthSummaryTotals = {
    totalOpening: 0,
    totalBilled: 0,
    totalAdvance: 0,
    totalPaid: 0,
    totalPending: 0,
    totalCredit: 0,
    netClosing: 0,
    countPaid: 0,
    countPartial: 0,
    countUnpaid: 0,
    countCredit: 0,
    totalCustomers: customersKhata.length,
  }

  for (const item of customersKhata) {
    totals.totalOpening += item.openingBalance
    totals.totalBilled += item.totalBilled
    totals.totalAdvance += item.advancePaid
    totals.totalPaid += item.totalPaid
    totals.netClosing += item.closingBalance

    if (item.closingBalance > 0) {
      totals.totalPending += item.closingBalance
    } else if (item.closingBalance < 0) {
      totals.totalCredit += Math.abs(item.closingBalance)
    }

    switch (item.status) {
      case "PAID":
        totals.countPaid++
        break
      case "PARTIALLY_PAID":
        totals.countPartial++
        break
      case "UNPAID":
        totals.countUnpaid++
        break
      case "CREDIT":
        totals.countCredit++
        break
    }
  }

  return totals
}

/**
 * Builds a friendly WhatsApp reminder message tailored by customer language.
 */
export function generateWhatsAppReminderMessage({
  customerName,
  dairyName,
  monthKey,
  openingBalance,
  totalBilled,
  totalPaid,
  closingBalance,
  upiId,
  language = "en",
}: {
  customerName: string
  dairyName: string
  monthKey: string
  openingBalance: number
  totalBilled: number
  totalPaid: number
  closingBalance: number
  upiId?: string
  language?: "en" | "hi" | "mr"
}): string {
  const [year, month] = monthKey.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(month, 10) - 1] || monthKey
  const monthLabel = `${monthName} ${year}`

  const formattedOpening = formatINR(openingBalance)
  const formattedBilled = formatINR(totalBilled)
  const formattedPaid = formatINR(totalPaid)
  const formattedClosing = formatINR(Math.abs(closingBalance))

  if (language === "hi") {
    let msg = `नमस्ते ${customerName} जी,\n\n${dairyName} से आपका ${monthLabel} का दूध बिल विवरण:\n`
    if (openingBalance > 0) msg += `• पिछला बकाया: ${formattedOpening}\n`
    msg += `• इस महीने का बिल: ${formattedBilled}\n`
    if (totalPaid > 0) msg += `• जमा की गई राशि: ${formattedPaid}\n`
    msg += `\n*कुल देय राशि: ${formattedClosing}*\n\n`
    if (upiId) msg += `आप Google Pay / PhonePe / Paytm से इस UPI ID पर भुगतान कर सकते हैं:\n*${upiId}*\n\n`
    msg += `कृपया समय पर भुगतान करें। धन्यवाद!`
    return msg
  }

  if (language === "mr") {
    let msg = `नमस्कार ${customerName} जी,\n\n${dairyName} कडून आपले ${monthLabel} चे दुधाचे बिल तपशील:\n`
    if (openingBalance > 0) msg += `• मागील बाकी: ${formattedOpening}\n`
    msg += `• या महिन्याचे बिल: ${formattedBilled}\n`
    if (totalPaid > 0) msg += `• जमा केलेली रक्कम: ${formattedPaid}\n`
    msg += `\n*एकूण येणे बाकी: ${formattedClosing}*\n\n`
    if (upiId) msg += `आपण UPI द्वारे खालील आयडीवर रक्कम पाठवू शकता:\n*${upiId}*\n\n`
    msg += `कृपया लवकरात लवकर बिल जमा करावे. धन्यवाद!`
    return msg
  }

  // Default English
  let msg = `Dear ${customerName},\n\nGreetings from ${dairyName}. Here is your milk bill statement for ${monthLabel}:\n`
  if (openingBalance > 0) msg += `• Previous Balance: ${formattedOpening}\n`
  msg += `• Current Month Billed: ${formattedBilled}\n`
  if (totalPaid > 0) msg += `• Payments Received: ${formattedPaid}\n`
  msg += `\n*Total Pending Due: ${formattedClosing}*\n\n`
  if (upiId) msg += `You can pay via UPI (GPay/PhonePe/Paytm) to:\n*${upiId}*\n\n`
  msg += `Kindly clear the dues at your earliest convenience. Thank you!`
  return msg
}

/**
 * Builds a direct wa.me link with encoded message text.
 */
export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizePhone(phone)
  const internationalPhone = normalized.length === 10 ? `91${normalized}` : normalized
  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`
}
