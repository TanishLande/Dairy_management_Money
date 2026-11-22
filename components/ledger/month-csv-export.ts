import { formatINR, paiseToRupees } from "@/lib/money"
import { formatDisplayDate } from "@/lib/dates"
import type { MonthLedgerData } from "@/server/queries/ledger"

/**
 * Generates and triggers a browser download for a month's ledger CSV.
 */
export function exportMonthLedgerCSV(data: MonthLedgerData) {
  const headers = [
    "Date",
    "Day",
    "Stock Purchased (INR)",
    "Cash Received (INR)",
    "UPI Received (INR)",
    "Card Received (INR)",
    "Other Expenses (INR)",
    "Total Received (INR)",
    "Total Billed (INR)",
    "Added to Receivables (INR)",
    "Net Cashflow (INR)",
    "Notes",
  ]

  const escapeCSV = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '""'
    const str = String(val).replace(/"/g, '""')
    return `"${str}"`
  }

  const rows: string[] = []
  rows.push(headers.map(escapeCSV).join(","))

  for (const day of data.days) {
    const row = [
      escapeCSV(day.date),
      escapeCSV(`Day ${day.dayNumber} (${formatDisplayDate(day.date)})`),
      escapeCSV(paiseToRupees(day.stockPurchased).toFixed(2)),
      escapeCSV(paiseToRupees(day.cashReceived).toFixed(2)),
      escapeCSV(paiseToRupees(day.upiReceived).toFixed(2)),
      escapeCSV(paiseToRupees(day.cardReceived).toFixed(2)),
      escapeCSV(paiseToRupees(day.otherExpenses).toFixed(2)),
      escapeCSV(paiseToRupees(day.totalReceived).toFixed(2)),
      escapeCSV(paiseToRupees(day.totalBilled).toFixed(2)),
      escapeCSV(paiseToRupees(day.billedMinusReceived).toFixed(2)),
      escapeCSV(paiseToRupees(day.netCashflow).toFixed(2)),
      escapeCSV(day.notes || ""),
    ]
    rows.push(row.join(","))
  }

  // Bottom Totals Row
  const totalsRow = [
    escapeCSV(`MONTH TOTALS (${data.monthKey})`),
    escapeCSV("ALL DAYS"),
    escapeCSV(paiseToRupees(data.totals.stockPurchased).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.cashReceived).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.upiReceived).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.cardReceived).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.otherExpenses).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.totalReceived).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.totalBilled).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.billedMinusReceived).toFixed(2)),
    escapeCSV(paiseToRupees(data.totals.netCashflow).toFixed(2)),
    escapeCSV(`Net: ${formatINR(data.totals.netCashflow)}`),
  ]
  rows.push(totalsRow.join(","))

  const csvContent = "\uFEFF" + rows.join("\r\n") // UTF-8 BOM for Excel compatibility
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.setAttribute("href", url)
  link.setAttribute("download", `DairyBook_Ledger_${data.monthKey}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
