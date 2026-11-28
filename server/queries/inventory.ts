import { db } from "@/db"
import { products, dailyInventoryIntake, dailyLedgers } from "@/db/schema"
import { eq, asc } from "drizzle-orm"

export interface DailyInventoryProductItem {
  productId: string
  name: string
  unit: string
  defaultRate: number // in paise
  quantity: number // e.g. 50
  rate: number // in paise
  amount: number // in paise (quantity * rate)
  notes?: string
}

export interface DailyInventoryPayload {
  date: string
  items: DailyInventoryProductItem[]
  totalAmountPaise: number
  totalVolume: number
  ledgerStockPurchasedPaise: number
}

export async function getDailyInventoryData(date: string): Promise<DailyInventoryPayload> {
  // Fetch active products sorted
  const allProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(asc(products.sortOrder), asc(products.name))

  // Fetch saved intake for this date
  const intakeRows = await db
    .select()
    .from(dailyInventoryIntake)
    .where(eq(dailyInventoryIntake.date, date))

  const intakeMap = new Map(intakeRows.map((r) => [r.productId, r]))

  // Check ledger for existing recorded stock purchased
  const ledgerRes = await db
    .select({ stockPurchased: dailyLedgers.stockPurchased })
    .from(dailyLedgers)
    .where(eq(dailyLedgers.date, date))
    .limit(1)

  const ledgerStockPurchasedPaise = ledgerRes[0]?.stockPurchased ?? 0

  let totalAmountPaise = 0
  let totalVolume = 0

  const items: DailyInventoryProductItem[] = allProducts.map((p) => {
    const saved = intakeMap.get(p.id)
    const qty = saved ? Number(saved.quantity) : 0
    const rate = saved ? saved.rate : p.defaultRate
    const amount = saved ? saved.amount : Math.round(qty * rate)

    totalAmountPaise += amount
    totalVolume += qty

    return {
      productId: p.id,
      name: p.name,
      unit: p.unit,
      defaultRate: p.defaultRate,
      quantity: qty,
      rate,
      amount,
      notes: saved?.notes || "",
    }
  })

  return {
    date,
    items,
    totalAmountPaise,
    totalVolume,
    ledgerStockPurchasedPaise,
  }
}
