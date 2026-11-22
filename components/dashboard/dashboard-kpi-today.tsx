"use client"

import { ShoppingCart, IndianRupee, Truck, WalletCards } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"

interface DashboardKpiTodayProps {
  ordersCount: number
  billed: number
  stockPurchased: number
  cashReceived: number
  upiReceived: number
  cardReceived: number
  totalReceived: number
  hasLedgerEntry: boolean
}

export function DashboardKpiToday({
  ordersCount,
  billed,
  stockPurchased,
  cashReceived,
  upiReceived,
  cardReceived,
  totalReceived,
  hasLedgerEntry,
}: DashboardKpiTodayProps) {
  const paymentBreakdown = [
    `Cash: ${formatINR(cashReceived)}`,
    `UPI: ${formatINR(upiReceived)}`,
    cardReceived > 0 ? `Card: ${formatINR(cardReceived)}` : null,
  ]
    .filter(Boolean)
    .join(" • ")

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
          <span>Today&apos;s Operations</span>
          <span className="text-xs font-normal text-muted-foreground">(Real-time IST)</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Today's Orders"
          value={ordersCount.toLocaleString("en-IN")}
          icon={ShoppingCart}
          variant="default"
          description={
            ordersCount > 0
              ? `${ordersCount} customer deliveries recorded`
              : "No orders logged yet today"
          }
        />

        <StatCard
          title="Today's Total Billing"
          value={formatINR(billed)}
          icon={IndianRupee}
          variant="primary"
          description="Sum of quantities × rate for today"
        />

        <StatCard
          title="Today's Stock Purchased"
          value={formatINR(stockPurchased)}
          icon={Truck}
          variant="warning"
          description={
            hasLedgerEntry
              ? "Recorded in daily ledger"
              : "Daily ledger not yet saved"
          }
        />

        <StatCard
          title="Today's Money Received"
          value={formatINR(totalReceived)}
          icon={WalletCards}
          variant="success"
          description={paymentBreakdown || "No collections logged yet"}
        />
      </div>
    </div>
  )
}
