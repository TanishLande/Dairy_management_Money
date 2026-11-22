import { describe, it, expect } from "vitest"
import {
  calculateClosingBalance,
  getKhataStatus,
  getPreviousMonthKey,
  getNextMonthKey,
  calculateRunningBalances,
  calculateMonthSummary,
  generateWhatsAppReminderMessage,
  buildWhatsAppLink,
  type StatementItem,
} from "@/lib/khata"

describe("Monthly Khata Logic (/lib/khata.ts)", () => {
  describe("Normal Month calculation", () => {
    it("computes closing balance correctly when customer pays in full", () => {
      // Opening: 0, Billed: ₹2,400 (240000 paise), Paid: ₹2,400, Advance: 0
      const closing = calculateClosingBalance({
        openingBalance: 0,
        totalBilled: 240000,
        advancePaid: 0,
        totalPaid: 240000,
      })
      expect(closing).toBe(0)

      const status = getKhataStatus({
        openingBalance: 0,
        totalBilled: 240000,
        advancePaid: 0,
        totalPaid: 240000,
        closingBalance: closing,
      })
      expect(status).toBe("PAID")
    })

    it("computes closing balance with opening balance brought forward", () => {
      // Opening: ₹500, Billed: ₹2,000, Paid: ₹2,500
      const closing = calculateClosingBalance({
        openingBalance: 50000,
        totalBilled: 200000,
        advancePaid: 0,
        totalPaid: 250000,
      })
      expect(closing).toBe(0)
      expect(
        getKhataStatus({
          openingBalance: 50000,
          totalBilled: 200000,
          advancePaid: 0,
          totalPaid: 250000,
          closingBalance: closing,
        })
      ).toBe("PAID")
    })
  })

  describe("Partial Payment calculation", () => {
    it("computes partial payment with pending balance carried forward", () => {
      // E.g. ₹2.5L billed, customer pays ₹2.2L, remaining ₹30k pending
      // Billed: ₹2,50,000 (25000000 paise), Paid: ₹2,20,000 (22000000 paise)
      const closing = calculateClosingBalance({
        openingBalance: 0,
        totalBilled: 25000000,
        advancePaid: 0,
        totalPaid: 22000000,
      })
      expect(closing).toBe(3000000) // ₹30,000 in paise

      const status = getKhataStatus({
        openingBalance: 0,
        totalBilled: 25000000,
        advancePaid: 0,
        totalPaid: 22000000,
        closingBalance: closing,
      })
      expect(status).toBe("PARTIALLY_PAID")
    })
  })

  describe("Advance payment", () => {
    it("deducts advance paid from closing balance", () => {
      // Billed: ₹3,000, Advance Paid: ₹1,000, Further Paid: ₹1,500, Remaining: ₹500
      const closing = calculateClosingBalance({
        openingBalance: 0,
        totalBilled: 300000,
        advancePaid: 100000,
        totalPaid: 150000,
      })
      expect(closing).toBe(50000) // ₹500

      const status = getKhataStatus({
        openingBalance: 0,
        totalBilled: 300000,
        advancePaid: 100000,
        totalPaid: 150000,
        closingBalance: closing,
      })
      expect(status).toBe("PARTIALLY_PAID")
    })
  })

  describe("Overpayment / Credit", () => {
    it("results in negative closing balance and CREDIT status when customer overpays", () => {
      // Billed: ₹2,000 (200000 paise), Paid: ₹3,000 (300000 paise)
      const closing = calculateClosingBalance({
        openingBalance: 0,
        totalBilled: 200000,
        advancePaid: 0,
        totalPaid: 300000,
      })
      expect(closing).toBe(-100000) // -₹1,000 (Customer has ₹1000 credit)

      const status = getKhataStatus({
        openingBalance: 0,
        totalBilled: 200000,
        advancePaid: 0,
        totalPaid: 300000,
        closingBalance: closing,
      })
      expect(status).toBe("CREDIT")
    })
  })

  describe("Month rollover across year boundary", () => {
    it("rolls over month correctly across year boundary (December to January)", () => {
      expect(getNextMonthKey("2026-12")).toBe("2027-01")
      expect(getPreviousMonthKey("2027-01")).toBe("2026-12")
    })

    it("rolls over normal months correctly", () => {
      expect(getNextMonthKey("2026-05")).toBe("2026-06")
      expect(getPreviousMonthKey("2026-05")).toBe("2026-04")
      expect(getNextMonthKey("2026-09")).toBe("2026-10")
      expect(getPreviousMonthKey("2026-10")).toBe("2026-09")
    })
  })

  describe("Zero-activity Customer", () => {
    it("handles zero-activity customer with 0 opening balance", () => {
      const closing = calculateClosingBalance({
        openingBalance: 0,
        totalBilled: 0,
        advancePaid: 0,
        totalPaid: 0,
      })
      expect(closing).toBe(0)

      const status = getKhataStatus({
        openingBalance: 0,
        totalBilled: 0,
        advancePaid: 0,
        totalPaid: 0,
        closingBalance: closing,
      })
      expect(status).toBe("PAID")
    })

    it("handles zero-activity customer with existing pending opening balance", () => {
      // Customer didn't buy anything this month, but still has past pending opening balance ₹1,200
      const closing = calculateClosingBalance({
        openingBalance: 120000,
        totalBilled: 0,
        advancePaid: 0,
        totalPaid: 0,
      })
      expect(closing).toBe(120000)

      const status = getKhataStatus({
        openingBalance: 120000,
        totalBilled: 0,
        advancePaid: 0,
        totalPaid: 0,
        closingBalance: closing,
      })
      expect(status).toBe("UNPAID")
    })
  })

  describe("Running Balances Statement calculation", () => {
    it("computes progressive running balance across orders and payments chronologically", () => {
      const opening = 50000 // ₹500 opening
      const items: StatementItem[] = [
        {
          id: "1",
          date: "2026-11-01",
          type: "ORDER",
          description: "2.0 L Buffalo Milk",
          debit: 15000, // +₹150
          credit: 0,
        },
        {
          id: "2",
          date: "2026-11-02",
          type: "ORDER",
          description: "2.0 L Buffalo Milk",
          debit: 15000, // +₹150
          credit: 0,
        },
        {
          id: "3",
          date: "2026-11-05",
          type: "PAYMENT",
          description: "UPI Payment (GPay)",
          debit: 0,
          credit: 60000, // -₹600
        },
        {
          id: "4",
          date: "2026-11-06",
          type: "ORDER",
          description: "1.0 L Cow Milk",
          debit: 6000, // +₹60
          credit: 0,
        },
      ]

      const withBalances = calculateRunningBalances(opening, items)
      expect(withBalances.length).toBe(4)
      expect(withBalances[0].runningBalance).toBe(65000) // 500 + 150 = 650
      expect(withBalances[1].runningBalance).toBe(80000) // 650 + 150 = 800
      expect(withBalances[2].runningBalance).toBe(20000) // 800 - 600 = 200
      expect(withBalances[3].runningBalance).toBe(26000) // 200 + 60 = 260
    })
  })

  describe("Month Summary aggregation", () => {
    it("aggregates totals across multiple customers accurately", () => {
      const customers = [
        {
          openingBalance: 10000,
          totalBilled: 50000,
          advancePaid: 0,
          totalPaid: 60000,
          closingBalance: 0,
          status: "PAID" as const,
        },
        {
          openingBalance: 0,
          totalBilled: 100000,
          advancePaid: 0,
          totalPaid: 70000,
          closingBalance: 30000,
          status: "PARTIALLY_PAID" as const,
        },
        {
          openingBalance: 20000,
          totalBilled: 80000,
          advancePaid: 0,
          totalPaid: 0,
          closingBalance: 100000,
          status: "UNPAID" as const,
        },
        {
          openingBalance: 0,
          totalBilled: 40000,
          advancePaid: 0,
          totalPaid: 50000,
          closingBalance: -10000,
          status: "CREDIT" as const,
        },
      ]

      const summary = calculateMonthSummary(customers)
      expect(summary.totalCustomers).toBe(4)
      expect(summary.totalOpening).toBe(30000)
      expect(summary.totalBilled).toBe(270000)
      expect(summary.totalPaid).toBe(180000)
      expect(summary.totalPending).toBe(130000) // 30000 + 100000
      expect(summary.totalCredit).toBe(10000) // |-10000|
      expect(summary.netClosing).toBe(120000) // 130000 - 10000
      expect(summary.countPaid).toBe(1)
      expect(summary.countPartial).toBe(1)
      expect(summary.countUnpaid).toBe(1)
      expect(summary.countCredit).toBe(1)
    })
  })

  describe("WhatsApp Reminder Message Generation", () => {
    it("builds a formatted WhatsApp reminder with breakdown and UPI", () => {
      const msg = generateWhatsAppReminderMessage({
        customerName: "Rahul Sharma",
        dairyName: "Gokul Dairy",
        monthKey: "2026-11",
        openingBalance: 50000,
        totalBilled: 250000,
        totalPaid: 100000,
        closingBalance: 200000,
        upiId: "gokuldairy@okaxis",
        language: "en",
      })

      expect(msg).toContain("Rahul Sharma")
      expect(msg).toContain("Gokul Dairy")
      expect(msg).toContain("November 2026")
      expect(msg).toContain("₹2,000.00")
      expect(msg).toContain("gokuldairy@okaxis")
    })

    it("creates a valid wa.me link with phone number and text", () => {
      const link = buildWhatsAppLink("9822012345", "Hello Gokul Dairy")
      expect(link).toContain("https://wa.me/919822012345?text=Hello%20Gokul%20Dairy")
    })
  })
})
