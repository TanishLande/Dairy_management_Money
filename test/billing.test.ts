import { describe, it, expect } from "vitest"
import { formatINR } from "@/lib/money"

describe("Billing & Daily Calculations", () => {
  describe("Order Line Item Calculation", () => {
    it("computes accurate paise amounts for fractional dairy quantities", () => {
      // 1.5 litres of Cow Milk at ₹60/L (6000 paise)
      const qty1 = 1.5
      const rate1 = 6000
      const amount1 = Math.round(qty1 * rate1)
      expect(amount1).toBe(9000) // ₹90.00

      // 0.5 kg of Paneer at ₹380/kg (38000 paise)
      const qty2 = 0.5
      const rate2 = 38000
      const amount2 = Math.round(qty2 * rate2)
      expect(amount2).toBe(19000) // ₹190.00

      // 0.25 kg of Ghee at ₹650/kg (65000 paise)
      const qty3 = 0.25
      const rate3 = 65000
      const amount3 = Math.round(qty3 * rate3)
      expect(amount3).toBe(16250) // ₹162.50
    })

    it("applies special rates over default rates", () => {
      const defaultRate = 6500 // ₹65.00
      const specialRate = 6000 // ₹60.00 special discount for hotel customer
      const qty = 10 // 10 litres

      const effectiveRate = specialRate ?? defaultRate
      const lineTotal = Math.round(qty * effectiveRate)
      expect(lineTotal).toBe(60000) // ₹600.00 instead of ₹650.00
    })

    it("calculates customer daily row total and grand total", () => {
      const customerOrders = [
        { customerId: "c1", items: [{ qty: 2, rate: 6000 }, { qty: 0.5, rate: 38000 }] }, // 12000 + 19000 = 31000 (₹310)
        { customerId: "c2", items: [{ qty: 1.5, rate: 6000 }] }, // 9000 (₹90)
        { customerId: "c3", items: [{ qty: 0, rate: 6000 }] }, // 0
      ]

      const customerTotals = customerOrders.map((c) =>
        c.items.reduce((sum, item) => sum + Math.round(item.qty * item.rate), 0)
      )

      expect(customerTotals).toEqual([31000, 9000, 0])

      const grandTotal = customerTotals.reduce((acc, curr) => acc + curr, 0)
      expect(grandTotal).toBe(40000) // ₹400.00
      expect(formatINR(grandTotal)).toBe("₹400.00")
    })
  })

  describe("Daily Ledger Arithmetic", () => {
    it("computes end-of-day reconciliation: total received, receivables added, and net cashflow", () => {
      // Day summary:
      const dayOrdersBilled = 2500000 // ₹25,000 billed today
      const cashReceived = 1200000 // ₹12,000 in cash
      const upiReceived = 800000 // ₹8,000 in UPI
      const cardReceived = 200000 // ₹2,000 in Card
      const stockPurchased = 1800000 // ₹18,000 paid for milk procurement
      const otherExpenses = 150000 // ₹1,500 electricity & transport

      // 1. Total received
      const totalReceived = cashReceived + upiReceived + cardReceived
      expect(totalReceived).toBe(2200000) // ₹22,000

      // 2. Billed minus received (added to pending receivables)
      const addedToReceivables = dayOrdersBilled - totalReceived
      expect(addedToReceivables).toBe(300000) // ₹3,000 uncollected today

      // 3. Net operational cashflow = received - procurement - other expenses
      const netCashflow = totalReceived - stockPurchased - otherExpenses
      expect(netCashflow).toBe(250000) // +₹2,500 positive cashflow
      expect(formatINR(netCashflow)).toBe("₹2,500.00")
    })

    it("handles negative net cashflow (loss/procurement heavy day) correctly", () => {
      const cashReceived = 500000 // ₹5,000
      const upiReceived = 300000 // ₹3,000
      const cardReceived = 0
      const stockPurchased = 1200000 // ₹12,000 procurement
      const otherExpenses = 200000 // ₹2,000 maintenance

      const totalReceived = cashReceived + upiReceived + cardReceived // 800000
      const net = totalReceived - stockPurchased - otherExpenses // 800000 - 1200000 - 200000 = -600000 (-₹6,000)
      expect(net).toBe(-600000)
      expect(formatINR(net)).toBe("-₹6,000.00")
    })
  })
})
