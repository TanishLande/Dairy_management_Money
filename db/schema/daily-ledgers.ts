import {
  pgTable,
  uuid,
  date,
  text,
  bigint,
  timestamp,
  index,
} from "drizzle-orm/pg-core"

export const dailyLedgers = pgTable(
  "daily_ledgers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    date: date("date", { mode: "string" }).unique().notNull(), // YYYY-MM-DD
    stockPurchased: bigint("stock_purchased", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    cashReceived: bigint("cash_received", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    upiReceived: bigint("upi_received", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    cardReceived: bigint("card_received", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    otherExpenses: bigint("other_expenses", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("daily_ledgers_date_idx").on(table.date)]
)
