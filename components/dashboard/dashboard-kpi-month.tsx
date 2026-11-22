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
          <span>This Month&apos;s Performance</span>
          <span className="text-xs font-normal text-muted-foreground font-mono">({monthKey})</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Monthly Billed Sales"
          value={formatINR(billed)}
          icon={TrendingUp}
          variant="primary"
          description="Cumulative orders this month"
        />

        <StatCard
          title="Monthly Collections"
          value={formatINR(collected)}
          icon={CheckCircle2}
          variant="success"
          description="Received from payments & counter"
        />

        <StatCard
          title="Total Pending Dues"
          value={formatINR(pending)}
          icon={AlertTriangle}
          variant={pending > 0 ? "destructive" : "default"}
          description={
            customersWithDuesCount > 0
              ? `${customersWithDuesCount} customers with unpaid dues`
              : "All customer accounts clear"
          }
        />

        <StatCard
          title="Collection Rate"
          value={`${collectionRate.toFixed(1)}%`}
          icon={Percent}
          variant={collectionRate >= 85 ? "success" : collectionRate >= 70 ? "warning" : "destructive"}
          description={
            collectionRate >= 90
              ? "Healthy cash conversion"
              : "Reminders recommended"
          }
        />
      </div>
    </div>
  )
}
