import { describe, it, expect } from "vitest"
import {
  createCustomerSchema,
  createProductSchema,
  createOrderSchema,
  saveDailyLedgerSchema,
  saveDayOrdersSchema,
  createPaymentSchema,
  updatePaymentSchema,
  deletePaymentSchema,
  phoneSchema,
  normalizePhone,
  pincodeSchema,
  quantitySchema,
  moneyPaiseSchema,
} from "@/lib/validations"
import { updateSettingsSchema } from "@/lib/validations/settings"

describe("Validation Schemas", () => {
  describe("phoneSchema & normalizePhone", () => {
    it("accepts valid 10-digit Indian mobile numbers and normalizes them", () => {
      expect(phoneSchema.parse("9822012345")).toBe("9822012345")
      expect(normalizePhone(phoneSchema.parse("+91 9822012345"))).toBe("9822012345")
      expect(normalizePhone(phoneSchema.parse("09822012345"))).toBe("9822012345")
      expect(phoneSchema.parse("7890123456")).toBe("7890123456")
    })

    it("rejects invalid phone numbers", () => {
      expect(() => phoneSchema.parse("1234567890")).toThrow()
      expect(() => phoneSchema.parse("982201234")).toThrow()
      expect(() => phoneSchema.parse("abcdefghij")).toThrow()
    })
  })

  describe("pincodeSchema", () => {
    it("accepts valid 6-digit Indian PIN codes", () => {
      expect(pincodeSchema.parse("411038")).toBe("411038")
      expect(pincodeSchema.parse("110001")).toBe("110001")
    })

    it("rejects invalid pincodes", () => {
      expect(() => pincodeSchema.parse("011038")).toThrow()
      expect(() => pincodeSchema.parse("41103")).toThrow()
      expect(() => pincodeSchema.parse("4110389")).toThrow()
    })
  })

  describe("moneyPaiseSchema & quantitySchema", () => {
    it("validates positive integer paise", () => {
      expect(moneyPaiseSchema.parse(5000)).toBe(5000)
      expect(moneyPaiseSchema.parse(0)).toBe(0)
      expect(() => moneyPaiseSchema.parse(-100)).toThrow()
      expect(() => moneyPaiseSchema.parse(50.5)).toThrow()
    })

    it("validates quantity between 0 and 500", () => {
      expect(quantitySchema.parse(2.5)).toBe(2.5)
      expect(quantitySchema.parse(500)).toBe(500)
      expect(() => quantitySchema.parse(-1)).toThrow()
      expect(() => quantitySchema.parse(501)).toThrow()
    })
  })

  describe("createCustomerSchema", () => {
    it("validates valid customer input", () => {
      const parsed = createCustomerSchema.parse({
        name: "Rajesh Patil",
        phone: "9822011111",
        area: "Kothrud",
        city: "Pune",
        pincode: "411038",
        language: "mr",
        openingBalance: 250000,
      })
      expect(parsed.name).toBe("Rajesh Patil")
      expect(parsed.phone).toBe("9822011111")
      expect(parsed.openingBalance).toBe(250000)
    })
  })

  describe("createProductSchema", () => {
    it("validates valid product input", () => {
      const parsed = createProductSchema.parse({
        name: "Cow Milk",
        unit: "LITRE",
        defaultRate: 6000,
      })
      expect(parsed.name).toBe("Cow Milk")
      expect(parsed.defaultRate).toBe(6000)
    })
  })

  describe("createOrderSchema", () => {
    it("validates valid order and items", () => {
      const parsed = createOrderSchema.parse({
        customerId: "123e4567-e89b-12d3-a456-426614174000",
        date: "2026-11-22",
        items: [
          {
            productId: "223e4567-e89b-12d3-a456-426614174000",
            quantity: 2.5,
            rateAtTime: 6000,
            amount: 15000,
          },
        ],
      })
      expect(parsed.date).toBe("2026-11-22")
      expect(parsed.items.length).toBe(1)
    })
  })

  describe("saveDailyLedgerSchema", () => {
    it("validates daily ledger entry", () => {
      const parsed = saveDailyLedgerSchema.parse({
        date: "2026-11-22",
        stockPurchased: 2400000,
        cashReceived: 1450000,
        upiReceived: 1200000,
        cardReceived: 350000,
        otherExpenses: 50000,
        notes: "Morning milk batch + tempo fuel",
      })
      expect(parsed.stockPurchased).toBe(2400000)
      expect(parsed.cashReceived).toBe(1450000)
      expect(parsed.upiReceived).toBe(1200000)
      expect(parsed.cardReceived).toBe(350000)
      expect(parsed.otherExpenses).toBe(50000)
      expect(parsed.notes).toBe("Morning milk batch + tempo fuel")
    })

    it("applies defaults for missing money fields", () => {
      const parsed = saveDailyLedgerSchema.parse({
        date: "2026-11-22",
      })
      expect(parsed.stockPurchased).toBe(0)
      expect(parsed.cashReceived).toBe(0)
      expect(parsed.upiReceived).toBe(0)
      expect(parsed.cardReceived).toBe(0)
      expect(parsed.otherExpenses).toBe(0)
    })

    it("rejects invalid date format or negative amounts", () => {
      expect(() =>
        saveDailyLedgerSchema.parse({
          date: "22-11-2026",
          stockPurchased: 1000,
        })
      ).toThrow()

      expect(() =>
        saveDailyLedgerSchema.parse({
          date: "2026-11-22",
          stockPurchased: -500,
        })
      ).toThrow()
    })
  })

  describe("createPaymentSchema", () => {
    it("validates payment entry", () => {
      const parsed = createPaymentSchema.parse({
        customerId: "123e4567-e89b-12d3-a456-426614174000",
        date: "2026-11-22",
        amount: 220000,
        mode: "UPI",
        reference: "UPI/1234567890",
      })
      expect(parsed.amount).toBe(220000)
      expect(parsed.mode).toBe("UPI")
    })
  })

  describe("updateSettingsSchema", () => {
    it("validates valid settings and applies sensible defaults", () => {
      const parsed = updateSettingsSchema.parse({
        dairyName: "Gokul Dairy Farm",
        upiId: "gokul@oksbi",
        phone: "9822012345",
        address: "Market Yard, Pune",
        reminderCooldownDays: 5,
        highRiskAmountPaise: 2000000,
        highRiskDaysOverdue: 45,
        defaultLanguage: "mr",
      })
      expect(parsed.dairyName).toBe("Gokul Dairy Farm")
      expect(parsed.reminderCooldownDays).toBe(5)
      expect(parsed.highRiskAmountPaise).toBe(2000000)
      expect(parsed.highRiskDaysOverdue).toBe(45)
      expect(parsed.defaultLanguage).toBe("mr")
    })

    it("rejects invalid high risk thresholds or non-positive cooldown", () => {
      expect(() =>
        updateSettingsSchema.parse({
          dairyName: "Dairy",
          reminderCooldownDays: 0,
        })
      ).toThrow()

      expect(() =>
        updateSettingsSchema.parse({
          dairyName: "Dairy",
          highRiskAmountPaise: -100,
        })
      ).toThrow()
    })
  })

  describe("updatePaymentSchema & deletePaymentSchema", () => {
    it("validates payment updates and deletion payload", () => {
      const updated = updatePaymentSchema.parse({
        id: "123e4567-e89b-12d3-a456-426614174000",
        amount: 300000,
        mode: "CASH",
        date: "2026-11-22",
      })
      expect(updated.amount).toBe(300000)
      expect(updated.mode).toBe("CASH")

      const deleted = deletePaymentSchema.parse({
        id: "123e4567-e89b-12d3-a456-426614174000",
      })
      expect(deleted.id).toBe("123e4567-e89b-12d3-a456-426614174000")
    })
  })

  describe("saveDayOrdersSchema", () => {
    it("validates multi-customer daily order payload", () => {
      const parsed = saveDayOrdersSchema.parse({
        date: "2026-11-22",
        entries: [
          {
            customerId: "123e4567-e89b-12d3-a456-426614174000",
            items: [
              {
                productId: "223e4567-e89b-12d3-a456-426614174000",
                quantity: 2.5,
              },
              {
                productId: "323e4567-e89b-12d3-a456-426614174000",
                quantity: 0,
              },
            ],
          },
        ],
      })
      expect(parsed.date).toBe("2026-11-22")
      expect(parsed.entries.length).toBe(1)
      expect(parsed.entries[0].items[0].quantity).toBe(2.5)
    })

    it("rejects negative or excessive quantities", () => {
      expect(() =>
        saveDayOrdersSchema.parse({
          date: "2026-11-22",
          entries: [
            {
              customerId: "123e4567-e89b-12d3-a456-426614174000",
              items: [
                {
                  productId: "223e4567-e89b-12d3-a456-426614174000",
                  quantity: -1,
                },
              ],
            },
          ],
        })
      ).toThrow()

      expect(() =>
        saveDayOrdersSchema.parse({
          date: "2026-11-22",
          entries: [
            {
              customerId: "123e4567-e89b-12d3-a456-426614174000",
              items: [
                {
                  productId: "223e4567-e89b-12d3-a456-426614174000",
                  quantity: 600, // exceeds 500
                },
              ],
            },
          ],
        })
      ).toThrow()
    })
  })
})
