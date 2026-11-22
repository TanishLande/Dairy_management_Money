import { describe, it, expect } from "vitest"
import {
  rupeesToPaise,
  paiseToRupees,
  formatINR,
  parseMoneyInput,
} from "@/lib/money"

describe("Money Utilities", () => {
  describe("rupeesToPaise", () => {
    it("converts basic numbers accurately without float rounding glitches", () => {
      expect(rupeesToPaise(100)).toBe(10000)
      expect(rupeesToPaise(19.99)).toBe(1999)
      expect(rupeesToPaise(0.05)).toBe(5)
      expect(rupeesToPaise(0)).toBe(0)
    })

    it("converts large amounts up to lakh and crore", () => {
      expect(rupeesToPaise(250000)).toBe(25000000)
      expect(rupeesToPaise(10000000)).toBe(1000000000)
    })

    it("parses string representations with commas and symbols", () => {
      expect(rupeesToPaise("₹2,50,000")).toBe(25000000)
      expect(rupeesToPaise("2,50,000.50")).toBe(25000050)
      expect(rupeesToPaise("1,200.75")).toBe(120075)
      expect(rupeesToPaise("50.5")).toBe(5050)
    })

    it("handles negative numbers and edge cases", () => {
      expect(rupeesToPaise(-150.25)).toBe(-15025)
      expect(rupeesToPaise("-₹1,500")).toBe(-150000)
      expect(rupeesToPaise("")).toBe(0)
      expect(rupeesToPaise("invalid")).toBe(0)
    })
  })

  describe("paiseToRupees", () => {
    it("converts integer paise back to rupees", () => {
      expect(paiseToRupees(10000)).toBe(100)
      expect(paiseToRupees(25000000)).toBe(250000)
      expect(paiseToRupees(25050)).toBe(250.5)
      expect(paiseToRupees(0)).toBe(0)
      expect(paiseToRupees(-15000)).toBe(-150)
    })
  })

  describe("formatINR", () => {
    it("formats amounts in Indian numbering system (Lakh/Crore)", () => {
      expect(formatINR(25000000)).toBe("₹2,50,000.00")
      expect(formatINR(1000000000)).toBe("₹1,00,00,000.00")
      expect(formatINR(12345678)).toBe("₹1,23,456.78")
      expect(formatINR(5000)).toBe("₹50.00")
      expect(formatINR(0)).toBe("₹0.00")
    })

    it("supports formatting without paise when requested", () => {
      expect(formatINR(25000000, { showPaise: false })).toBe("₹2,50,000")
      expect(formatINR(5000, { showPaise: false })).toBe("₹50")
    })

    it("supports formatting without rupee symbol", () => {
      expect(formatINR(25000000, { symbol: false })).toBe("2,50,000.00")
      expect(formatINR(25000000, { symbol: false, showPaise: false })).toBe(
        "2,50,000"
      )
    })

    it("formats negative amounts cleanly", () => {
      expect(formatINR(-25000000)).toBe("-₹2,50,000.00")
      expect(formatINR(-25000000, { symbol: false })).toBe("-2,50,000.00")
    })
  })

  describe("parseMoneyInput", () => {
    it("parses user input from form controls into integer paise", () => {
      expect(parseMoneyInput("2,50,000")).toBe(25000000)
      expect(parseMoneyInput("₹ 1,500.50")).toBe(150050)
      expect(parseMoneyInput(500)).toBe(50000)
    })
  })
})
