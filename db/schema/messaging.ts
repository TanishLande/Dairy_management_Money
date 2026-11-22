import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  bigint,
  timestamp,
  index,
} from "drizzle-orm/pg-core"
import {
  languageEnum,
  reminderChannelEnum,
  reminderStatusEnum,
} from "./enums"
import { customers } from "./customers"

export const reminderLogs = pgTable(
  "reminder_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
    channel: reminderChannelEnum("channel").notNull(),
    message: text("message").notNull(),
    amountDue: bigint("amount_due", { mode: "number" }).notNull(), // in paise
    status: reminderStatusEnum("status").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow().notNull(),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("reminder_logs_customer_month_idx").on(
      table.customerId,
      table.month
    ),
    index("reminder_logs_customer_sent_at_idx").on(
      table.customerId,
      table.sentAt
    ),
    index("reminder_logs_sent_at_idx").on(table.sentAt),
  ]
)

export const messageTemplates = pgTable("message_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  language: languageEnum("language").notNull(),
  body: text("body").notNull(),
  isDefault: boolean("is_default").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})
