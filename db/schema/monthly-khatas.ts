import {
  pgTable,
  uuid,
  varchar,
  text,
  date,
  bigint,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core"
import { khataStatusEnum, paymentModeEnum } from "./enums"
import { customers } from "./customers"

export const monthlyKhatas = pgTable(
  "monthly_khatas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    month: varchar("month", { length: 7 }).notNull(), // YYYY-MM in IST
    openingBalance: bigint("opening_balance", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    totalBilled: bigint("total_billed", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    advancePaid: bigint("advance_paid", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    totalPaid: bigint("total_paid", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    closingBalance: bigint("closing_balance", { mode: "number" })
      .default(0)
      .notNull(), // in paise
    status: khataStatusEnum("status").default("OPEN").notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("monthly_khatas_customer_month_unique").on(
      table.customerId,
      table.month
    ),
    index("monthly_khatas_customer_month_idx").on(
      table.customerId,
      table.month
    ),
    index("monthly_khatas_month_idx").on(table.month),
  ]
)

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    khataMonth: varchar("khata_month", { length: 7 }), // YYYY-MM
    date: date("date", { mode: "string" }).notNull(), // YYYY-MM-DD
    amount: bigint("amount", { mode: "number" }).notNull(), // in paise
    mode: paymentModeEnum("mode").notNull(),
    reference: varchar("reference", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("payments_customer_date_idx").on(table.customerId, table.date),
    index("payments_khata_month_idx").on(table.khataMonth),
    index("payments_customer_khata_month_idx").on(
      table.customerId,
      table.khataMonth
    ),
    index("payments_date_idx").on(table.date),
  ]
)
