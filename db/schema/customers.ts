import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  bigint,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core"
import { languageEnum } from "./enums"
import { products } from "./products"

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    phone: varchar("phone", { length: 15 }).unique().notNull(),
    alternatePhone: varchar("alternate_phone", { length: 15 }),
    email: varchar("email", { length: 255 }),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    area: varchar("area", { length: 100 }),
    city: varchar("city", { length: 100 }),
    pincode: varchar("pincode", { length: 10 }),
    notes: text("notes"),
    language: languageEnum("language").default("en").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    openingBalance: bigint("opening_balance", { mode: "number" }).default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("customers_is_active_idx").on(table.isActive),
    index("customers_name_idx").on(table.name),
    index("customers_area_idx").on(table.area),
  ]
)

export const customerRates = pgTable(
  "customer_rates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    productId: uuid("product_id")
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),
    specialRate: bigint("special_rate", { mode: "number" }).notNull(), // in paise
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("customer_rates_customer_product_unique").on(
      table.customerId,
      table.productId
    ),
    index("customer_rates_product_id_idx").on(table.productId),
  ]
)
