import { describe, it, expect } from "vitest"
import {
  getAgeingBucket,
  getRiskLevel,
  calculateCollectionRate,
  calculateAgeingDistribution,
  generatePendingDuesCSV,
  type CustomerDueRow,
} from "@/lib/dues"

describe("Pending Dues Logic (/lib/dues.ts)", () => {
  describe("Ageing Buckets", () => {
    it("classifies days into correct ageing bucket", () => {
      expect(getAgeingBucket(0)).toBe("0-15")
      expect(getAgeingBucket(15)).toBe("0-15")
      expect(getAgeingBucket(16)).toBe("16-30")
      expect(getAgeingBucket(30)).toBe("16-30")
      expect(getAgeingBucket(31)).toBe("31-60")
      expect(getAgeingBucket(60)).toBe("31-60")
      expect(getAgeingBucket(61)).toBe("60+")
      expect(getAgeingBucket(120)).toBe("60+")
    })
  })

  describe("Risk Assessment", () => {
    it("flags high debt and long overdue as CRITICAL", () => {
      // Debt ₹15,000 (1500000 paise), 45 days overdue
      expect(getRiskLevel(1500000, 45)).toBe("CRITICAL")
    })

    it("flags large debt with low overdue days as HIGH", () => {
      // Debt ₹12,000, 10 days overdue
      expect(getRiskLevel(1200000, 10)).toBe("HIGH")
    })

    it("flags moderate debt or overdue as MEDIUM or LOW", () => {
      // Debt ₹3,000, 20 days overdue
      expect(getRiskLevel(300000, 20)).toBe("MEDIUM")
      // Debt ₹1,500, 5 days overdue
      expect(getRiskLevel(150000, 5)).toBe("LOW")
    })
  })

  describe("Collection Rate calculation", () => {
    it("calculates collection rate correctly", () => {
      // Billed ₹2,50,000, collected ₹2,20,000 -> 88.0%
      expect(calculateCollectionRate(22000000, 25000000)).toBe(88)
      // Collected everything -> 100%
      expect(calculateCollectionRate(25000000, 25000000)).toBe(100)
      // Zero billed -> 100%
      expect(calculateCollectionRate(0, 0)).toBe(100)
    })
  })

  describe("Ageing Distribution calculation", () => {
    it("groups customers into standard 4 buckets and calculates percentages", () => {
      const customers = [
        { pendingBalance: 100000, daysOverdue: 10 }, // 0-15: ₹1,000
        { pendingBalance: 200000, daysOverdue: 25 }, // 16-30: ₹2,000
        { pendingBalance: 300000, daysOverdue: 45 }, // 31-60: ₹3,000
        { pendingBalance: 400000, daysOverdue: 75 }, // 60+: ₹4,000
      ]

      const dist = calculateAgeingDistribution(customers)
      expect(dist.length).toBe(4)
      expect(dist[0].bucket).toBe("0-15")
      expect(dist[0].totalPending).toBe(100000)
      expect(dist[0].percentage).toBe(10) // 1k / 10k = 10%

      expect(dist[3].bucket).toBe("60+")
      expect(dist[3].totalPending).toBe(400000)
      expect(dist[3].percentage).toBe(40) // 4k / 10k = 40%
    })
  })

  describe("CSV Generation", () => {
    it("produces valid CSV string with headers and totals", () => {
      const row: CustomerDueRow = {
        customerId: "cust-1",
        name: "Suresh Patil",
        phone: "9822012345",
        area: "Kothrud",
        city: "Pune",
        language: "mr",
        openingBalance: 50000,
        totalBilled: 250000,
        advancePaid: 0,
        totalPaid: 100000,
        pendingBalance: 200000,
        daysOverdue: 35,
        ageingBucket: "31-60",
        riskLevel: "HIGH",
        lastPaymentDate: "2026-11-10",
        lastPaymentAmount: 100000,
        lastPaymentMode: "UPI",
        lastReminderSentAt: "2026-11-15",
        lastReminderChannel: "WHATSAPP",
        recentPayments: [{ date: "2026-11-10", amount: 100000, mode: "UPI" }],
      }

      const csv = generatePendingDuesCSV([row])
      expect(csv).toContain("Customer Name")
      expect(csv).toContain("Suresh Patil")
      expect(csv).toContain("9822012345")
      expect(csv).toContain("2000.00") // 200000 paise in rupees
      expect(csv).toContain("TOTALS")
    })
  })
})
