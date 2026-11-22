"use client"

import { formatINR } from "@/lib/money"
import { formatDisplayDate, todayIST } from "@/lib/dates"
import type { MonthLedgerData } from "@/server/queries/ledger"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Edit3, CheckCircle2 } from "lucide-react"

interface MonthLedgerTableProps {
  data: MonthLedgerData
  onSelectDay?: (date: string) => void
}

export function MonthLedgerTable({ data, onSelectDay }: MonthLedgerTableProps) {
  const { days, totals } = data
  const today = todayIST()

  return (
    <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <Table className="text-xs">
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[120px] font-semibold">Day / Date</TableHead>
              <TableHead className="text-right font-semibold">Stock Purchased</TableHead>
              <TableHead className="text-right font-semibold">Cash</TableHead>
              <TableHead className="text-right font-semibold">UPI</TableHead>
              <TableHead className="text-right font-semibold">Card</TableHead>
              <TableHead className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                Total Received
              </TableHead>
              <TableHead className="text-right font-semibold text-blue-600 dark:text-blue-400">
                Orders Billed
              </TableHead>
              <TableHead className="text-right font-semibold text-amber-600 dark:text-amber-400">
                Receivables +/-
              </TableHead>
              <TableHead className="text-right font-semibold">Net Cashflow</TableHead>
              <TableHead className="max-w-[150px] font-semibold">Notes</TableHead>
              <TableHead className="text-center font-semibold w-[80px]">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {days.map((row) => {
              const isToday = row.date === today
              const hasActivity = row.hasEntry

              return (
                <TableRow
                  key={row.date}
                  className={`hover:bg-muted/40 transition-colors ${
                    isToday ? "bg-primary/5 font-medium" : hasActivity ? "" : "opacity-60"
                  }`}
                >
                  {/* Day / Date */}
                  <TableCell className="font-medium whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{formatDisplayDate(row.date)}</span>
                      {isToday && (
                        <Badge variant="default" className="text-[10px] px-1 py-0 h-4">
                          Today
                        </Badge>
                      )}
                      {hasActivity && !isToday && (
                        <CheckCircle2 className="size-3 text-emerald-500" />
                      )}
                    </div>
                  </TableCell>

                  {/* Stock Purchased */}
                  <TableCell className="text-right font-mono">
                    {row.stockPurchased > 0 ? (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        {formatINR(row.stockPurchased, { showPaise: false })}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* Cash */}
                  <TableCell className="text-right font-mono">
                    {row.cashReceived > 0 ? (
                      formatINR(row.cashReceived, { showPaise: false })
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* UPI */}
                  <TableCell className="text-right font-mono">
                    {row.upiReceived > 0 ? (
                      formatINR(row.upiReceived, { showPaise: false })
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* Card */}
                  <TableCell className="text-right font-mono">
                    {row.cardReceived > 0 ? (
                      formatINR(row.cardReceived, { showPaise: false })
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* Total Received */}
                  <TableCell className="text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {row.totalReceived > 0 ? (
                      formatINR(row.totalReceived, { showPaise: false })
                    ) : (
                      <span className="text-muted-foreground font-normal">-</span>
                    )}
                  </TableCell>

                  {/* Orders Billed */}
                  <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                    {row.totalBilled > 0 ? (
                      formatINR(row.totalBilled, { showPaise: false })
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* Receivables +/- */}
                  <TableCell className="text-right font-mono">
                    {row.totalBilled > 0 || row.totalReceived > 0 ? (
                      <span
                        className={
                          row.billedMinusReceived > 0
                            ? "text-amber-600 dark:text-amber-400 font-medium"
                            : row.billedMinusReceived < 0
                            ? "text-emerald-600 dark:text-emerald-400 font-medium"
                            : "text-muted-foreground"
                        }
                      >
                        {formatINR(row.billedMinusReceived, { showPaise: false })}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>

                  {/* Net Cashflow */}
                  <TableCell className="text-right font-mono font-semibold">
                    {row.totalReceived > 0 || row.stockPurchased > 0 || row.otherExpenses > 0 ? (
                      <span
                        className={
                          row.netCashflow >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }
                      >
                        {formatINR(row.netCashflow, { showPaise: false })}
                      </span>
                    ) : (
                      <span className="text-muted-foreground font-normal">-</span>
                    )}
                  </TableCell>

                  {/* Notes */}
                  <TableCell className="max-w-[150px] truncate text-muted-foreground" title={row.notes || ""}>
                    {row.notes || "-"}
                  </TableCell>

                  {/* Action */}
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1 hover:text-primary"
                      onClick={() => onSelectDay?.(row.date)}
                    >
                      <Edit3 className="size-3" />
                      <span>Edit</span>
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}

            {/* Totals Row */}
            <TableRow className="bg-muted font-bold text-foreground border-t-2 border-border">
              <TableCell className="whitespace-nowrap font-bold">MONTH TOTALS</TableCell>
              <TableCell className="text-right font-mono text-rose-600 dark:text-rose-400">
                {formatINR(totals.stockPurchased, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono">
                {formatINR(totals.cashReceived, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono">
                {formatINR(totals.upiReceived, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono">
                {formatINR(totals.cardReceived, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                {formatINR(totals.totalReceived, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono text-blue-600 dark:text-blue-400">
                {formatINR(totals.totalBilled, { showPaise: false })}
              </TableCell>
              <TableCell className="text-right font-mono text-amber-600 dark:text-amber-400">
                {formatINR(totals.billedMinusReceived, { showPaise: false })}
              </TableCell>
              <TableCell
                className={`text-right font-mono ${
                  totals.netCashflow >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {formatINR(totals.netCashflow, { showPaise: false })}
              </TableCell>
              <TableCell colSpan={2} className="text-xs font-normal text-muted-foreground text-center">
                Net Margin: {formatINR(totals.netCashflow)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
