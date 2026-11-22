import {
  pgTable,
  uuid,
  date,
  numeric,
  bigint,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core"
import { customers } from "./customers"
import { products } from "./products"

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    date: date("date", { mode: "string" }).notNull(), // YYYY-MM-DD in IST
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("orders_customer_date_unique").on(table.customerId, table.date),
    index("orders_customer_date_idx").on(table.customerId, table.date),
    index("orders_date_idx").on(table.date),
  ]
)

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .references(() => orders.id, { onDelete: "cascade" })
      .notNull(),
    productId: uuid("product_id")
      .references(() => products.id, { onDelete: "restrict" })
      .notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
    rateAtTime: bigint("rate_at_time", { mode: "number" }).notNull(), // in paise
    amount: bigint("amount", { mode: "number" }).notNull(), // in paise
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    index("order_items_product_id_idx").on(table.productId),
  ]
)
