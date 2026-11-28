"use client"

import { TrendingUp, CheckCircle2, AlertTriangle, Percent } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { formatINR } from "@/lib/money"

interface DashboardKpiMonthProps {
  monthKey: string
  billed: number
  collected: number
  pending: number
  collectionRate: number
  customersWithDuesCount: number
}

export function DashboardKpiMonth({
  monthKey,
  billed,
  collected,
  pending,
  collectionRate,
  customersWithDuesCount,
}: DashboardKpiMonthProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
          <span>या महिन्याचा एकूण हिशोब (This Month&apos;s Performance)</span>
          <span className="text-xs font-normal text-muted-foreground font-mono">({monthKey})</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Monthly Billed Sales */}
        <StatCard
          title="महिन्याचे एकूण बिल (Monthly Billed)"
          value={formatINR(billed)}
          icon={TrendingUp}
          variant="primary"
          description="या महिन्यातील एकूण दूध व मालाचे झालेले बिल"
        />

        {/* 2. Monthly Collections */}
        <StatCard
          title="ग्राहकांकडून जमा रक्कम (Collections)"
          value={formatINR(collected)}
          icon={CheckCircle2}
          variant="success"
          description="या महिन्यात ग्राहकांकडून प्रत्यक्षात आलेले पैसे"
        />

        {/* 3. Total Pending Dues */}
        <StatCard
          title="एकूण येणे बाकी / थकबाकी (Pending Dues)"
          value={formatINR(pending)}
          icon={AlertTriangle}
          variant={pending > 0 ? "destructive" : "default"}
          description={
            customersWithDuesCount > 0
              ? `${customersWithDuesCount} ग्राहकांकडे पैसे येणे बाकी आहेत`
              : "सर्व ग्राहकांचा हिशोब पूर्ण चुकता (निरंक)"
          }
        />

        {/* 4. Collection Rate */}
        <StatCard
          title="पैसे वसुली प्रमाण (Collection Rate)"
          value={`${collectionRate.toFixed(1)}%`}
          icon={Percent}
          variant={collectionRate >= 85 ? "success" : collectionRate >= 70 ? "warning" : "destructive"}
          description={
            collectionRate >= 90
              ? "चांगली वसुली (पैसे वेळेवर जमा होत आहेत)"
              : "थकबाकीदारांना मेसेज पाठवणे गरजेचे आहे"
          }
        />
      </div>
    </div>
  )
}
