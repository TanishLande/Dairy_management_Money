/**
 * Money utilities for DairyBook.
 * All monetary amounts in the database are stored as integer PAISE (bigint mode: number).
 * 1 Rupee = 100 Paise.
 */

/**
 * Converts a rupee value (number or string) to integer paise.
 * Avoids floating point precision errors.
 * Example: rupeesToPaise(250000) => 25000000
 * Example: rupeesToPaise("2,50,000.50") => 25000050
 */
export function rupeesToPaise(rupees: number | string): number {
  if (typeof rupees === "string") {
    // Strip currency symbols, spaces, and commas
    const cleaned = rupees.replace(/[₹\s,]/g, "")
    if (!cleaned || isNaN(Number(cleaned))) {
      return 0
    }
    const parts = cleaned.split(".")
    const whole = parseInt(parts[0] || "0", 10)
    const sign = whole < 0 || cleaned.startsWith("-") ? -1 : 1
    const absWhole = Math.abs(whole)

    let fractionStr = parts[1] || "0"
    if (fractionStr.length === 1) {
      fractionStr += "0"
    } else if (fractionStr.length > 2) {
      fractionStr = fractionStr.slice(0, 2)
    }
    const fraction = parseInt(fractionStr, 10)

    return sign * (absWhole * 100 + fraction)
  }

  if (isNaN(rupees) || !isFinite(rupees)) {
    return 0
  }

  return Math.round(rupees * 100)
}

/**
 * Converts integer paise to rupees (decimal number).
 * Example: paiseToRupees(25000000) => 250000
 * Example: paiseToRupees(25050) => 250.5
 */
export function paiseToRupees(paise: number): number {
  if (isNaN(paise) || !isFinite(paise)) {
    return 0
  }
  return paise / 100
}

export interface FormatINROptions {
  showPaise?: boolean
  symbol?: boolean
}

/**
 * Formats integer paise into an Indian Rupee string with lakh/crore grouping.
 * Example: formatINR(25000000) => "₹2,50,000.00"
 * Example: formatINR(25000000, { showPaise: false }) => "₹2,50,000"
 * Example: formatINR(25000000, { symbol: false }) => "2,50,000.00"
 */
export function formatINR(
  paise: number,
  options: FormatINROptions = {}
): string {
  const { showPaise = true, symbol = true } = options

  if (isNaN(paise) || !isFinite(paise)) {
    paise = 0
  }

  const isNegative = paise < 0
  const absPaise = Math.abs(Math.round(paise))
  const rupees = Math.floor(absPaise / 100)
  const remainingPaise = absPaise % 100

  // Format integer rupees with Indian numbering system (2, 2, 3)
  const rupeesStr = rupees.toString()
  let formattedRupees = ""

  if (rupeesStr.length <= 3) {
    formattedRupees = rupeesStr
  } else {
    const lastThree = rupeesStr.substring(rupeesStr.length - 3)
    const otherNumbers = rupeesStr.substring(0, rupeesStr.length - 3)
    const grouped = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",")
    formattedRupees = `${grouped},${lastThree}`
  }

  let formatted = formattedRupees
  if (showPaise) {
    const paisePadded = remainingPaise.toString().padStart(2, "0")
    formatted = `${formattedRupees}.${paisePadded}`
  }

  const prefix = symbol ? (isNegative ? "-₹" : "₹") : isNegative ? "-" : ""
  return `${prefix}${formatted}`
}

/**
 * Parses user input string (from forms/inputs) into integer paise.
 * Safely handles rupee symbol, commas, negative signs, and decimals.
 * Example: parseMoneyInput("2,50,000") => 25000000
 * Example: parseMoneyInput("₹ 1,500.50") => 150050
 */
export function parseMoneyInput(input: string | number): number {
  if (typeof input === "number") {
    return rupeesToPaise(input)
  }
  return rupeesToPaise(input)
}
