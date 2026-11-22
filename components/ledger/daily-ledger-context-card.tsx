import { Receipt, Wallet, Clock, ArrowUpRight, ArrowDownRight, Banknote, QrCode, CreditCard } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/money"
import type { DailyLedgerContext } from "@/server/queries/ledger"

interface DailyLedgerContextCardsProps {
  context: DailyLedgerContext
}

export function DailyLedgerContextCards({ context }: DailyLedgerContextCardsProps) {
  const { totalBilled, totalReceived, billedMinusReceived, netCashflow, ledger } = context
  const isNetPositive = netCashflow >= 0

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Billed from Orders */}
      <Card className="border-border shadow-xs hover:border-primary/40 transition-colors">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Today&apos;s Orders Billed</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <Receipt className="size-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {formatINR(totalBilled)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
              <span>Auto-calculated from customer daily orders</span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Total Collections Received */}
      <Card className="border-border shadow-xs hover:border-emerald-500/40 transition-colors">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Total Money Received</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Wallet className="size-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatINR(totalReceived)}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                <Banknote className="size-3" /> {formatINR(ledger.cashReceived, { showPaise: false })}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                <QrCode className="size-3" /> {formatINR(ledger.upiReceived, { showPaise: false })}
              </span>
              {ledger.cardReceived > 0 && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                    <CreditCard className="size-3" /> {formatINR(ledger.cardReceived, { showPaise: false })}
                  </span>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Billed Minus Received (Added to Receivables) */}
      <Card className="border-border shadow-xs hover:border-amber-500/40 transition-colors">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Added to Receivables</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {formatINR(billedMinusReceived)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {billedMinusReceived > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  Uncollected today (carried into Khata)
                </span>
              ) : billedMinusReceived < 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  Advance/past dues collected
                </span>
              ) : (
                <span>Fully balanced today</span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 4. Net Daily Cashflow */}
      <Card className={`border-border shadow-xs transition-colors ${
        isNetPositive
          ? "hover:border-emerald-500/40"
          : "hover:border-rose-500/40"
      }`}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Net Day Cashflow</span>
            <div className={`p-2 rounded-lg ${
              isNetPositive
                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
            }`}>
              {isNetPositive ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-bold tracking-tight ${
              isNetPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}>
              {formatINR(netCashflow)}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
              <span>Received - Stock - Expenses</span>
              <Badge variant={isNetPositive ? "default" : "destructive"} className="text-[10px] px-1.5 py-0 h-4">
                {isNetPositive ? "Surplus" : "Deficit"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
