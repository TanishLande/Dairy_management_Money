import { describe, it, expect } from "vitest"
import {
  todayIST,
  monthKeyIST,
  startAndEndOfMonth,
  formatDisplayDate,
} from "@/lib/dates"

describe("Dates & IST Utilities", () => {
  describe("todayIST", () => {
    it("returns YYYY-MM-DD for a specific reference date in IST", () => {
      // 2026-11-22T00:00:00Z is 05:30 AM in IST on the same day
      const dateUTC = new Date("2026-11-22T00:00:00Z")
      expect(todayIST(dateUTC)).toBe("2026-11-22")

      // 2026-11-22T19:00:00Z is 00:30 AM next day (Nov 23) in IST (+05:30)
      const dateLateUTC = new Date("2026-11-22T19:00:00Z")
      expect(todayIST(dateLateUTC)).toBe("2026-11-23")
    })

    it("returns a valid YYYY-MM-DD for current time", () => {
      const today = todayIST()
      expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })

  describe("monthKeyIST", () => {
    it("returns YYYY-MM for a date string", () => {
      expect(monthKeyIST("2026-11-22")).toBe("2026-11")
      expect(monthKeyIST("2026-03-01")).toBe("2026-03")
    })

    it("returns YYYY-MM in IST for a Date object across timezone boundaries", () => {
      // 2026-11-30T19:00:00Z is 2026-12-01 00:30 AM in IST
      const dateCrossingMonth = new Date("2026-11-30T19:00:00Z")
      expect(monthKeyIST(dateCrossingMonth)).toBe("2026-12")
    })
  })

  describe("startAndEndOfMonth", () => {
    it("computes start and end days for standard 31-day months", () => {
      const nov = startAndEndOfMonth("2026-11")
      expect(nov.startDay).toBe("2026-11-01")
      expect(nov.endDay).toBe("2026-11-30")

      const dec = startAndEndOfMonth("2026-12")
      expect(dec.startDay).toBe("2026-12-01")
      expect(dec.endDay).toBe("2026-12-31")
    })

    it("correctly identifies leap year and non-leap year February", () => {
      // 2024 is leap year -> 29 days
      const leapFeb = startAndEndOfMonth("2024-02")
      expect(leapFeb.startDay).toBe("2024-02-01")
      expect(leapFeb.endDay).toBe("2024-02-29")

      // 2026 is non-leap year -> 28 days
      const regularFeb = startAndEndOfMonth("2026-02")
      expect(regularFeb.startDay).toBe("2026-02-01")
      expect(regularFeb.endDay).toBe("2026-02-28")
    })
  })

  describe("formatDisplayDate", () => {
    it("formats ISO string date to readable format", () => {
      expect(formatDisplayDate("2026-11-22")).toBe("22 Nov 2026")
      expect(formatDisplayDate("2026-01-05")).toBe("05 Jan 2026")
    })

    it("optionally includes day of the week", () => {
      expect(
        formatDisplayDate("2026-11-22", { includeDayOfWeek: true })
      ).toBe("Sunday, 22 Nov 2026")
    })
  })
})
