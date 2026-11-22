import { format, parseISO } from "date-fns"
import { formatInTimeZone } from "date-fns-tz"

export const IST_TIMEZONE = "Asia/Kolkata"

/**
 * Helper to get date parts in Asia/Kolkata (IST) timezone.
 */
function getISTDateParts(referenceDate: Date = new Date()): {
  year: string
  month: string
  day: string
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  // en-CA formats as YYYY-MM-DD
  const [year, month, day] = formatter.format(referenceDate).split("-")
  return { year, month, day }
}

/**
 * Returns the current date in IST as "YYYY-MM-DD".
 * Optional referenceDate allows deterministic testing.
 */
export function todayIST(referenceDate?: Date): string {
  const { year, month, day } = getISTDateParts(referenceDate)
  return `${year}-${month}-${day}`
}

/**
 * Returns the month key "YYYY-MM" in IST.
 * Accepts a Date object or a date string (YYYY-MM-DD).
 */
export function monthKeyIST(date?: Date | string): string {
  if (!date) {
    const { year, month } = getISTDateParts()
    return `${year}-${month}`
  }

  if (typeof date === "string") {
    // If string like "YYYY-MM-DD" or "YYYY-MM"
    const match = date.match(/^(\d{4})-(\d{2})/)
    if (match) {
      return `${match[1]}-${match[2]}`
    }
    const parsed = parseISO(date)
    const { year, month } = getISTDateParts(parsed)
    return `${year}-${month}`
  }

  const { year, month } = getISTDateParts(date)
  return `${year}-${month}`
}

/**
 * Returns the first and last day of a given month key "YYYY-MM".
 * Example: startAndEndOfMonth("2026-02") => { startDay: "2026-02-01", endDay: "2026-02-28" }
 * Example: startAndEndOfMonth("2024-02") => { startDay: "2024-02-01", endDay: "2024-02-29" }
 */
export function startAndEndOfMonth(monthKey: string): {
  startDay: string
  endDay: string
} {
  const [yearStr, monthStr] = monthKey.split("-")
  const year = parseInt(yearStr, 10)
  const month = parseInt(monthStr, 10)

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    throw new Error(`Invalid monthKey: "${monthKey}". Expected format: "YYYY-MM"`)
  }

  // Day 0 of month + 1 gives the last day of month
  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const paddedLast = lastDate.toString().padStart(2, "0")

  return {
    startDay: `${yearStr}-${monthStr}-01`,
    endDay: `${yearStr}-${monthStr}-${paddedLast}`,
  }
}

export interface FormatDisplayDateOptions {
  includeDayOfWeek?: boolean
}

/**
 * Formats a "YYYY-MM-DD" date string or Date into a readable display string.
 * Example: "2026-11-22" => "22 Nov 2026"
 * With includeDayOfWeek: "Sunday, 22 Nov 2026"
 */
export function formatDisplayDate(
  day: string | Date,
  options: FormatDisplayDateOptions = {}
): string {
  const { includeDayOfWeek = false } = options
  const pattern = includeDayOfWeek ? "EEEE, dd MMM yyyy" : "dd MMM yyyy"

  if (typeof day === "string") {
    const parts = day.split("-")
    if (parts.length === 3) {
      // Anchor at local noon (12:00:00) so no local timezone offset (-12 to +14) shifts the day
      const d = new Date(
        parseInt(parts[0], 10),
        parseInt(parts[1], 10) - 1,
        parseInt(parts[2], 10),
        12,
        0,
        0
      )
      return format(d, pattern)
    }
    return formatInTimeZone(parseISO(day), IST_TIMEZONE, pattern)
  }

  return formatInTimeZone(day, IST_TIMEZONE, pattern)
}
