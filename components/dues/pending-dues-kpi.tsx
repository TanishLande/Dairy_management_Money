import {
  AlertTriangle,
  Users,
  CalendarClock,
  Wallet,
  Percent,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { formatINR } from "@/lib/money"
import type { PendingDuesPayload } from "@/server/queries/dues"

interface PendingDuesKPIProps {
  kpis: PendingDuesPayload["kpis"]
}

export function PendingDuesKPI({ kpis }: PendingDuesKPIProps) {
  const {
    totalPending,
    customersWithDues,
    oldestDueAge,
    collectedThisMonth,
    collectionRate,
  } = kpis

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {/* 1. Total Pending */}
      <Card className="border-border shadow-xs hover:border-rose-500/40 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Pending Dues</span>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
              {formatINR(totalPending)}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Total stuck receivables
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Customers with Dues */}
      <Card className="border-border shadow-xs hover:border-border transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Customers with Dues</span>
            <div className="p-1.5 rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
              <Users className="size-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold tracking-tight text-foreground">
              {customersWithDues} <span className="text-xs font-normal text-muted-foreground">accounts</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Requiring payment follow-up
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 3. Oldest Due Age */}
      <Card className="border-border shadow-xs hover:border-amber-500/40 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Oldest Due Age</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <CalendarClock className="size-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {oldestDueAge} <span className="text-xs font-normal text-muted-foreground">days</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Maximum debt duration
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 4. Collected This Month */}
      <Card className="border-border shadow-xs hover:border-emerald-500/40 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Collected This Month</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Wallet className="size-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatINR(collectedThisMonth)}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Incoming collections
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 5. Collection Rate */}
      <Card className="border-border shadow-xs hover:border-blue-500/40 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Collection Rate</span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <Percent className="size-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
              {collectionRate.toFixed(1)}%
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(collectionRate, 100)}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
