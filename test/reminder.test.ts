import { describe, it, expect } from "vitest"
import {
  renderReminderTemplate,
  isCustomerEligibleForReminder,
  normalizePhoneE164,
  e164PhoneSchema,
  DEFAULT_TEMPLATES,
  createTemplateValues,
  type ReminderTemplateValues,
} from "@/lib/reminder"

describe("Reminder System (/lib/reminder.ts)", () => {
  describe("Template Renderer", () => {
    it("substitutes all supported placeholders properly", () => {
      const template = "Hello {customer_name}, your bill for {month} is {total_bill}, paid {paid_amount}, due {pending_amount}. Pay {dairy_name} at {upi_id}."
      const values: ReminderTemplateValues = {
        customer_name: "Ramesh Pawar",
        month: "November 2026",
        total_bill: "₹2,500.00",
        paid_amount: "₹1,000.00",
        pending_amount: "₹1,500.00",
        dairy_name: "Shree Dairy",
        upi_id: "shreedairy@upi",
      }

      const rendered = renderReminderTemplate(template, values)
      expect(rendered).toBe("Hello Ramesh Pawar, your bill for November 2026 is ₹2,500.00, paid ₹1,000.00, due ₹1,500.00. Pay Shree Dairy at shreedairy@upi.")
    })

    it("renders default templates for English, Hindi, and Marathi", () => {
      const values = createTemplateValues({
        customerName: "Rahul Sharma",
        pendingPaise: 200000,
        billedPaise: 300000,
        paidPaise: 100000,
        monthKey: "2026-11",
        dairyName: "Gokul Dairy",
        upiId: "gokul@upi",
      })

      const enRendered = renderReminderTemplate(DEFAULT_TEMPLATES.en, values)
      expect(enRendered).toContain("Rahul Sharma")
      expect(enRendered).toContain("Gokul Dairy")
      expect(enRendered).toContain("November 2026")
      expect(enRendered).toContain("₹2,000.00")
      expect(enRendered).toContain("gokul@upi")

      const hiRendered = renderReminderTemplate(DEFAULT_TEMPLATES.hi, values)
      expect(hiRendered).toContain("नमस्ते Rahul Sharma जी")
      expect(hiRendered).toContain("₹2,000.00")

      const mrRendered = renderReminderTemplate(DEFAULT_TEMPLATES.mr, values)
      expect(mrRendered).toContain("नमस्कार Rahul Sharma जी")
      expect(mrRendered).toContain("₹2,000.00")
    })
  })

  describe("Phone Normalization to E.164 (+91)", () => {
    it("normalizes 10-digit Indian numbers to E.164 (+91XXXXXXXXXX)", () => {
      expect(normalizePhoneE164("9822012345")).toBe("+919822012345")
      expect(normalizePhoneE164("+91 98220 12345")).toBe("+919822012345")
      expect(normalizePhoneE164("09822012345")).toBe("+919822012345")
    })

    it("validates and transforms with e164PhoneSchema", () => {
      expect(e164PhoneSchema.parse("9822012345")).toBe("+919822012345")
      expect(e164PhoneSchema.parse("09822012345")).toBe("+919822012345")
      expect(() => e164PhoneSchema.parse("12345")).toThrow()
    })
  })

  describe("Eligibility Filter", () => {
    const baseCandidate = {
      customerId: "cust-1",
      pendingBalance: 250000, // ₹2,500
      phone: "9822012345",
      lastReminderSentAt: null,
    }

    it("marks customer with positive balance and valid phone as eligible", () => {
      const result = isCustomerEligibleForReminder(baseCandidate, 3)
      expect(result.eligible).toBe(true)
    })

    it("rejects customers with zero or negative (credit) balance", () => {
      const zeroDue = isCustomerEligibleForReminder({ ...baseCandidate, pendingBalance: 0 })
      expect(zeroDue.eligible).toBe(false)
      expect(zeroDue.reason).toContain("zero")

      const creditDue = isCustomerEligibleForReminder({ ...baseCandidate, pendingBalance: -50000 })
      expect(creditDue.eligible).toBe(false)
      expect(creditDue.reason).toContain("credit")
    })

    it("rejects customers with invalid phone numbers", () => {
      const invalidPhone = isCustomerEligibleForReminder({ ...baseCandidate, phone: "invalid" })
      expect(invalidPhone.eligible).toBe(false)
      expect(invalidPhone.reason).toContain("phone")
    })

    it("enforces cooldown period", () => {
      const now = new Date("2026-11-22T12:00:00Z")
      // Sent yesterday (1 day ago), with 3-day cooldown
      const recentReminder = isCustomerEligibleForReminder(
        { ...baseCandidate, lastReminderSentAt: new Date("2026-11-21T12:00:00Z") },
        3,
        now
      )
      expect(recentReminder.eligible).toBe(false)
      expect(recentReminder.reason).toContain("cooldown")

      // Sent 4 days ago, with 3-day cooldown -> should be eligible
      const pastCooldown = isCustomerEligibleForReminder(
        { ...baseCandidate, lastReminderSentAt: new Date("2026-11-18T12:00:00Z") },
        3,
        now
      )
      expect(pastCooldown.eligible).toBe(true)
    })
  })
})
