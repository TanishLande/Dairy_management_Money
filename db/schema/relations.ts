import { relations } from "drizzle-orm"
import { customers, customerRates } from "./customers"
import { products } from "./products"
import { orders, orderItems } from "./orders"
import { monthlyKhatas, payments } from "./monthly-khatas"
import { reminderLogs } from "./messaging"

export const customersRelations = relations(customers, ({ many }) => ({
  rates: many(customerRates),
  orders: many(orders),
  khatas: many(monthlyKhatas),
  payments: many(payments),
  reminderLogs: many(reminderLogs),
}))

export const productsRelations = relations(products, ({ many }) => ({
  customerRates: many(customerRates),
  orderItems: many(orderItems),
}))

export const customerRatesRelations = relations(customerRates, ({ one }) => ({
  customer: one(customers, {
    fields: [customerRates.customerId],
    references: [customers.id],
  }),
  product: one(products, {
    fields: [customerRates.productId],
    references: [products.id],
  }),
}))

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}))

export const monthlyKhatasRelations = relations(monthlyKhatas, ({ one }) => ({
  customer: one(customers, {
    fields: [monthlyKhatas.customerId],
    references: [customers.id],
  }),
}))

export const paymentsRelations = relations(payments, ({ one }) => ({
  customer: one(customers, {
    fields: [payments.customerId],
    references: [customers.id],
  }),
}))

export const reminderLogsRelations = relations(reminderLogs, ({ one }) => ({
  customer: one(customers, {
    fields: [reminderLogs.customerId],
    references: [customers.id],
  }),
}))
