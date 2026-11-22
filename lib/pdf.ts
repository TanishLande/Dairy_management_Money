import { jsPDF } from "jspdf"
import { formatINR } from "./money"
import { formatDisplayDate } from "./dates"
import type { CustomerKhataStatementPayload } from "@/server/queries/khata"

/**
 * Generates and downloads a customer's monthly khata statement as a clean PDF.
 */
export function generateCustomerKhataPDF(payload: CustomerKhataStatementPayload) {
  const { customer, dairySettings, monthKey, openingBalance, totalBilled, advancePaid, totalPaid, closingBalance, status, statement } = payload

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 14
  let y = 18

  // Helper for text formatting
  const [year, month] = monthKey.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(month, 10) - 1] || monthKey
  const monthTitle = `${monthName} ${year}`

  // 1. Dairy Header
  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.setTextColor(26, 43, 76) // Deep Navy
  doc.text(dairySettings.dairyName || "DairyBook", margin, y)

  y += 6
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  const contactParts = []
  if (dairySettings.phone) contactParts.push(`Phone: ${dairySettings.phone}`)
  if (dairySettings.upiId) contactParts.push(`UPI ID: ${dairySettings.upiId}`)
  if (dairySettings.address) contactParts.push(dairySettings.address)
  if (contactParts.length > 0) {
    doc.text(contactParts.join("  |  "), margin, y)
    y += 5
  }

  // Divider
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.5)
  doc.line(margin, y, pageWidth - margin, y)
  y += 8

  // 2. Title & Customer Info Box
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(margin, y, pageWidth - margin * 2, 28, 2, 2, "F")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.setTextColor(15, 23, 42)
  doc.text(`Customer: ${customer.name}`, margin + 4, y + 7)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.setTextColor(71, 85, 105)
  doc.text(`Mobile: ${customer.phone || "-"}`, margin + 4, y + 13)
  const addr = [customer.addressLine1, customer.area, customer.city].filter(Boolean).join(", ")
  doc.text(`Address: ${addr || "Standard Delivery"}`, margin + 4, y + 19)

  // Right side: Statement details
  const rightX = pageWidth - margin - 4
  doc.setFont("helvetica", "bold")
  doc.text(`MONTHLY STATEMENT: ${monthTitle.toUpperCase()}`, rightX, y + 7, { align: "right" })
  doc.setFont("helvetica", "normal")
  doc.text(`Date: ${formatDisplayDate(new Date())}`, rightX, y + 13, { align: "right" })
  doc.text(`Status: ${status}`, rightX, y + 19, { align: "right" })

  y += 34

  // 3. Statement Table Header
  const colDate = margin
  const colDesc = margin + 28
  const colDebit = pageWidth - margin - 65
  const colCredit = pageWidth - margin - 35
  const colBal = pageWidth - margin - 2

  doc.setFillColor(241, 245, 249)
  doc.rect(margin, y, pageWidth - margin * 2, 7, "F")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(8.5)
  doc.setTextColor(51, 65, 85)
  doc.text("Date", colDate + 2, y + 5)
  doc.text("Particulars / Description", colDesc, y + 5)
  doc.text("Billed (INR)", colDebit, y + 5, { align: "right" })
  doc.text("Paid (INR)", colCredit, y + 5, { align: "right" })
  doc.text("Balance (INR)", colBal, y + 5, { align: "right" })

  y += 8

  // Opening Balance Row
  doc.setFont("helvetica", "italic")
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text("01", colDate + 2, y + 4)
  doc.text("Opening Balance Brought Forward", colDesc, y + 4)
  doc.setFont("helvetica", "normal")
  doc.text("-", colDebit, y + 4, { align: "right" })
  doc.text("-", colCredit, y + 4, { align: "right" })
  doc.text(formatINR(openingBalance), colBal, y + 4, { align: "right" })
  y += 6

  // Statement Items
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)

  for (const item of statement) {
    // Check page overflow
    if (y > pageHeight - 38) {
      doc.addPage()
      y = 18
      // Reprint header
      doc.setFillColor(241, 245, 249)
      doc.rect(margin, y, pageWidth - margin * 2, 7, "F")
      doc.setFont("helvetica", "bold")
      doc.setFontSize(8.5)
      doc.setTextColor(51, 65, 85)
      doc.text("Date", colDate + 2, y + 5)
      doc.text("Particulars / Description", colDesc, y + 5)
      doc.text("Billed (INR)", colDebit, y + 5, { align: "right" })
      doc.text("Paid (INR)", colCredit, y + 5, { align: "right" })
      doc.text("Balance (INR)", colBal, y + 5, { align: "right" })
      y += 8
      doc.setFont("helvetica", "normal")
      doc.setFontSize(8)
    }

    const isOrder = item.type === "ORDER"
    doc.setTextColor(isOrder ? 15 : 22, isOrder ? 23 : 101, isOrder ? 42 : 52)

    doc.text(item.date.slice(8, 10), colDate + 2, y + 4)

    // Truncate long descriptions if needed
    const maxDescWidth = colDebit - colDesc - 4
    const splitDesc = doc.splitTextToSize(item.description, maxDescWidth)
    doc.text(splitDesc[0], colDesc, y + 4)

    doc.text(item.debit > 0 ? formatINR(item.debit, { showPaise: false }) : "-", colDebit, y + 4, { align: "right" })
    doc.text(item.credit > 0 ? formatINR(item.credit, { showPaise: false }) : "-", colCredit, y + 4, { align: "right" })
    doc.text(formatINR(item.runningBalance, { showPaise: false }), colBal, y + 4, { align: "right" })

    y += 5.5
  }

  // 4. Closing Summary Box
  y = Math.max(y + 4, 180)
  if (y > pageHeight - 45) {
    doc.addPage()
    y = 18
  }

  doc.setDrawColor(203, 213, 225)
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(margin, y, pageWidth - margin * 2, 32, 2, 2, "FD")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9)
  doc.setTextColor(15, 23, 42)
  doc.text(`Closing Summary (${monthTitle})`, margin + 4, y + 6)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)

  doc.text(`Opening Balance: ${formatINR(openingBalance)}`, margin + 4, y + 13)
  doc.text(`Total Billed: ${formatINR(totalBilled)}`, margin + 4, y + 19)

  const midX = margin + 70
  doc.text(`Advance Paid: ${formatINR(advancePaid)}`, midX, y + 13)
  doc.text(`Payments Received: ${formatINR(totalPaid)}`, midX, y + 19)

  // Net Dues Highlight
  const sumRightX = pageWidth - margin - 6
  doc.setFont("helvetica", "bold")
  doc.setFontSize(10)
  const isCredit = closingBalance < 0
  doc.setTextColor(isCredit ? 16 : 225, isCredit ? 185 : 29, isCredit ? 129 : 72)
  doc.text(
    `${isCredit ? "Advance / Credit" : "Total Pending Dues"}: ${formatINR(Math.abs(closingBalance))}`,
    sumRightX,
    y + 13,
    { align: "right" }
  )

  if (dairySettings.upiId) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`Pay online to UPI ID: ${dairySettings.upiId}`, sumRightX, y + 20, { align: "right" })
  }

  // Footer
  doc.setFont("helvetica", "italic")
  doc.setFontSize(7.5)
  doc.setTextColor(148, 163, 184)
  doc.text(
    `Computer generated statement by DairyBook for ${dairySettings.dairyName || "DairyBook"}. Contact dairy for any discrepancies.`,
    margin,
    pageHeight - 8
  )

  const cleanName = customer.name.replace(/[^a-zA-Z0-9]/g, "_")
  doc.save(`DairyBook_Khata_${cleanName}_${monthKey}.pdf`)
}
