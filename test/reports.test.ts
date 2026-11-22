import { describe, it, expect } from "vitest"
import {
  resolveDateRange,
  calculateProfitMetrics,
  calculatePaymentModeDistribution,
  generateMonthlyProfitCSV,
  generateProductSalesCSV,
  generateCustomerSalesCSV,
  generatePaymentModeCSV,
} from "@/lib/reports"

describe("Reports & Analytics Library", () => {
  describe("resolveDateRange", () => {
    const fixedDate = new Date("2026-11-22T10:00:00Z")

    it("resolves this_month correctly", () => {
      const res = resolveDateRange("this_month", fixedDate)
      expect(res.startDate).toBe("2026-11-01")
      expect(res.endDate).toBe("2026-11-30")
      expect(res.preset).toBe("this_month")
      expect(res.label).toContain("November 2026")
    })

    it("resolves last_month correctly", () => {
      const res = resolveDateRange("last_month", fixedDate)
      expect(res.startDate).toBe("2026-10-01")
      expect(res.endDate).toBe("2026-10-31")
      expect(res.preset).toBe("last_month")
      expect(res.label).toContain("October 2026")
    })

    it("resolves last_30_days correctly", () => {
      const res = resolveDateRange("last_30_days", fixedDate)
      expect(res.endDate).toBe("2026-11-22")
      expect(res.startDate).toBe("2026-10-24")
      expect(res.label).toBe("Last 30 Days")
    })

    it("resolves custom date range when provided", () => {
      const res = resolveDateRange("custom", fixedDate, "2026-05-01", "2026-05-15")
      expect(res.startDate).toBe("2026-05-01")
      expect(res.endDate).toBe("2026-05-15")
      expect(res.preset).toBe("custom")
    })
  })

  describe("calculateProfitMetrics", () => {
    it("computes net profit and positive margin percentage", () => {
      // Billed: ₹1,00,000 (10,000,000 paise)
      // Stock: ₹60,000 (6,000,000 paise)
      // Expenses: ₹10,000 (1,000,000 paise)
      const res = calculateProfitMetrics(10000000, 6000000, 1000000)
      expect(res.netProfit).toBe(3000000) // ₹30,000
      expect(res.marginPercent).toBe(30.0) // 30%
    })

    it("handles zero or negative billing gracefully without NaN", () => {
      const res = calculateProfitMetrics(0, 500000, 200000)
      expect(res.netProfit).toBe(-700000)
      expect(res.marginPercent).toBe(0)
    })
  })

  describe("calculatePaymentModeDistribution", () => {
    it("aggregates amounts by payment mode and calculates shares accurately", () => {
      const payments = [
        { mode: "CASH", amount: 600000 }, // ₹6,000 (60%)
        { mode: "UPI", amount: 300000 }, // ₹3,000 (30%)
        { mode: "CASH", amount: 100000 }, // ₹1,000 (10% -> cash total 70%)
      ]
      const dist = calculatePaymentModeDistribution(payments)
      expect(dist).toHaveLength(2)

      const cash = dist.find((d) => d.mode === "CASH")
      expect(cash?.amount).toBe(700000)
      expect(cash?.count).toBe(2)
      expect(cash?.percentage).toBe(70.0)

      const upi = dist.find((d) => d.mode === "UPI")
      expect(upi?.amount).toBe(300000)
      expect(upi?.count).toBe(1)
      expect(upi?.percentage).toBe(30.0)
    })
  })

  describe("CSV Generators", () => {
    it("generates valid Monthly Profit CSV with UTF-8 BOM", () => {
      const csv = generateMonthlyProfitCSV(
        [
          {
            period: "2026-11",
            billed: 25000000,
            stockPurchased: 15000000,
            expenses: 2000000,
            netProfit: 8000000,
            marginPercent: 32.0,
          },
        ],
        {
          billed: 25000000,
          stockPurchased: 15000000,
          expenses: 2000000,
          netProfit: 8000000,
          marginPercent: 32.0,
        }
      )

      expect(csv.startsWith("\uFEFF")).toBe(true)
      expect(csv).toContain("Period,Billed Sales (Rs)")
      expect(csv).toContain("2026-11,250000.00,150000.00,20000.00,80000.00,32.0%")
      expect(csv).toContain("TOTAL,250000.00,150000.00,20000.00,80000.00,32.0%")
    })

    it("generates valid Product Sales CSV with UTF-8 BOM", () => {
      const csv = generateProductSalesCSV(
        [
          {
            productName: "Cow Milk",
            unit: "LITRE",
            quantitySold: 1250.5,
            revenue: 7503000,
            averageRate: 6000,
            percentageShare: 75.0,
          },
        ],
        {
          quantitySold: 1250.5,
          revenue: 7503000,
        }
      )

      expect(csv.startsWith("\uFEFF")).toBe(true)
      expect(csv).toContain("Product Name,Unit,Quantity Sold")
      expect(csv).toContain("Cow Milk,LITRE,1250.500,60.00,75030.00,75.0%")
      expect(csv).toContain("TOTAL,-,1250.500,-,75030.00,100.0%")
    })

    it("generates valid Customer Sales CSV", () => {
      const csv = generateCustomerSalesCSV(
        [
          {
            customerName: "Ramesh Sharma",
            phone: "9876543210",
            area: "Civil Lines",
            orderCount: 30,
            totalBilled: 450000,
            totalPaid: 400000,
            netBalance: 50000,
          },
        ],
        {
          totalBilled: 450000,
          totalPaid: 400000,
          netBalance: 50000,
        }
      )

      expect(csv).toContain("Ramesh Sharma,9876543210,Civil Lines,30,4500.00,4000.00,500.00")
      expect(csv).toContain("TOTAL,-,-,30,4500.00,4000.00,500.00")
    })

    it("generates valid Payment Mode CSV", () => {
      const csv = generatePaymentModeCSV(
        [
          {
            mode: "UPI",
            amount: 5000000,
            count: 45,
            percentage: 62.5,
          },
        ],
        5000000,
        45
      )

      expect(csv).toContain("Payment Mode,Transactions Count,Total Amount (Rs),Percentage Share (%)")
      expect(csv).toContain("UPI,45,50000.00,62.5%")
      expect(csv).toContain("TOTAL,45,50000.00,100.0%")
    })
  })
})
