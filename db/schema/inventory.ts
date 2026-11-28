import {
  pgTable,
  uuid,
  date,
  numeric,
  bigint,
  text,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core"
import { products } from "./products"

export const dailyInventoryIntake = pgTable(
  "daily_inventory_intake",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    date: date("date", { mode: "string" }).notNull(), // YYYY-MM-DD in IST
    productId: uuid("product_id")
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    rate: bigint("rate", { mode: "number" }).notNull(), // in paise per unit
    amount: bigint("amount", { mode: "number" }).notNull(), // in paise = quantity * rate
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("daily_inventory_intake_date_product_unique").on(table.date, table.productId),
    index("daily_inventory_intake_date_idx").on(table.date),
    index("daily_inventory_intake_product_idx").on(table.productId),
  ]
)
