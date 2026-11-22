import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  bigint,
  jsonb,
  timestamp,
  index,
} from "drizzle-orm/pg-core"
import { languageEnum } from "./enums"

export const settings = pgTable("settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  dairyName: varchar("dairy_name", { length: 255 })
    .default("DairyBook")
    .notNull(),
  upiId: varchar("upi_id", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  reminderCooldownDays: integer("reminder_cooldown_days").default(3).notNull(),
  highRiskAmountPaise: bigint("high_risk_amount_paise", { mode: "number" })
    .default(1000000)
    .notNull(),
  highRiskDaysOverdue: integer("high_risk_days_overdue").default(30).notNull(),
  defaultLanguage: languageEnum("default_language").default("en").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    action: varchar("action", { length: 100 }).notNull(),
    entity: varchar("entity", { length: 100 }).notNull(),
    entityId: varchar("entity_id", { length: 255 }),
    details: jsonb("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_action_idx").on(table.action),
    index("audit_logs_entity_idx").on(table.entity),
  ]
)
