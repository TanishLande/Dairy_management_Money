"use client"

import { useRouter } from "next/navigation"
import { Download, RefreshCw, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { generatePendingDuesCSV } from "@/lib/dues"
import { PendingDuesKPI } from "./pending-dues-kpi"
import { AgeingBarChart } from "./ageing-bar-chart"
import { PendingDuesTable } from "./pending-dues-table"
import { BulkReminderDialog } from "./bulk-reminder-dialog"
import type { PendingDuesPayload } from "@/server/queries/dues"
import type { PendingRemindersPreviewPayload } from "@/server/queries/messaging"

interface PendingDuesViewProps {
  payload: PendingDuesPayload
  dairyName?: string
  upiId?: string | null
  reminderPreview?: PendingRemindersPreviewPayload
}

export function PendingDuesView({
  payload,
  dairyName = "DairyBook",
  upiId,
  reminderPreview,
}: PendingDuesViewProps) {
  const router = useRouter()
  const { kpis, ageingDistribution, dues, areas, monthKey, today } = payload

  const handleExportCSV = () => {
    const csvContent = generatePendingDuesCSV(dues)
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)

    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `DairyBook_Pending_Dues_${today}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const criticalCount = dues.filter((d) => d.riskLevel === "CRITICAL").length
  const highRiskCount = dues.filter((d) => d.riskLevel === "HIGH").length

  return (
    <div className="space-y-6">
      {/* Top Banner if Critical Accounts exist */}
      {criticalCount > 0 && (
        <div className="rounded-xl border border-rose-300 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-600 text-white shrink-0">
              <ShieldAlert className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                {criticalCount} Critical Risk Account{criticalCount > 1 ? "s" : ""}{highRiskCount > 0 ? ` & ${highRiskCount} High Risk` : ""} Overdue &gt; 30 Days (₹10,000+)
              </p>
              <p className="text-[11px] text-rose-700/90 dark:text-rose-300/80">
                Immediate follow-up recommended before dispatching tomorrow morning&apos;s milk batches.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="text-xs h-8 bg-background border-rose-300 text-rose-800 dark:border-rose-800 dark:text-rose-300"
            >
              <Download className="size-3.5 mr-1.5" />
              <span>Export Overdue List</span>
            </Button>
          </div>
        </div>
      )}

      {/* 5 KPI Cards */}
      <PendingDuesKPI kpis={kpis} />

      {/* Receivables Ageing Bar Chart */}
      <AgeingBarChart data={ageingDistribution} />

      {/* Table Section Header */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span>Customer Receivables & Ageing List</span>
              <span className="text-xs font-normal text-muted-foreground">
                ({dues.length} accounts with pending balance)
              </span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Filter by delivery area, overdue duration, or debt amount. Record payments directly to update balances in real-time.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {reminderPreview && (
              <BulkReminderDialog
                recipients={reminderPreview.recipients}
                monthKey={monthKey}
                cooldownDays={reminderPreview.cooldownDays}
                onComplete={() => router.refresh()}
              />
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 text-xs h-8 shadow-xs"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              className="h-8 w-8 p-0"
              title="Refresh Dues"
            >
              <RefreshCw className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Pending Dues Table */}
        <PendingDuesTable
          dues={dues}
          monthKey={monthKey}
          areas={areas}
          dairyName={dairyName}
          upiId={upiId}
          onPaymentSuccess={() => router.refresh()}
        />
      </div>
    </div>
  )
}
