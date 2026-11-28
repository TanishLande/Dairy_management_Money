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
    `रोख (Cash): ${formatINR(cashReceived)}`,
    `ऑनलाईन (UPI): ${formatINR(upiReceived)}`,
    cardReceived > 0 ? `कार्ड: ${formatINR(cardReceived)}` : null,
  ]
    .filter(Boolean)
    .join(" • ")

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
          <span>आजचा व्यवहार (Today&apos;s Operations)</span>
          <span className="text-xs font-normal text-muted-foreground">(थेट आजचा हिशोब • Real-time)</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Today's Orders / Customer Deliveries */}
        <StatCard
          title="आजचे ग्राहक वाटप (Today's Orders)"
          value={ordersCount.toLocaleString("en-IN")}
          icon={ShoppingCart}
          variant="default"
          description={
            ordersCount > 0
              ? `${ordersCount} ग्राहकांना दूध/माल वाटप केले`
              : "आज अजून कोणत्याही ग्राहकाची नोंद नाही"
          }
        />

        {/* 2. Today's Total Billing */}
        <StatCard
          title="आजचे एकूण बिल (Today's Total Billing)"
          value={formatINR(billed)}
          icon={IndianRupee}
          variant="primary"
          description="आज वाटप केलेल्या मालाचे एकूण बिल (दर × प्रमाण)"
        />

        {/* 3. Today's Stock Purchased */}
        <StatCard
          title="आजची दूध/माल खरेदी (Stock Purchased)"
          value={formatINR(stockPurchased)}
          icon={Truck}
          variant="warning"
          description={
            hasLedgerEntry
              ? "दैनिक हिशोबात नोंद केली आहे"
              : "आजचा खरेदी हिशोब अजून सेव्ह केला नाही"
          }
        />

        {/* 4. Today's Money Received / Galla */}
        <StatCard
          title="आज आलेले पैसे / गल्ला (Money Received)"
          value={formatINR(totalReceived)}
          icon={WalletCards}
          variant="success"
          description={paymentBreakdown || "आज अजून जमा रक्कम नोंदवलेली नाही"}
        />
      </div>
    </div>
  )
}
