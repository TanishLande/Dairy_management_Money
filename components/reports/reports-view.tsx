"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Download,
  Printer,
  TrendingUp,
  Package,
  Users,
  Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportsDateFilter } from "./reports-date-filter"
import { ProfitOverviewReport } from "./profit-overview-report"
import { ProductSalesReport } from "./product-sales-report"
import { CustomerSalesReport } from "./customer-sales-report"
import { PaymentModeReport } from "./payment-mode-report"
import { type ReportsPayload } from "@/server/queries/reports"
import {
  type DateRangePreset,
  generateMonthlyProfitCSV,
  generateProductSalesCSV,
  generateCustomerSalesCSV,
  generatePaymentModeCSV,
} from "@/lib/reports"
import { toast } from "sonner"

interface ReportsViewProps {
  initialData: ReportsPayload
  initialPreset: DateRangePreset
}

export function ReportsView({ initialData, initialPreset }: ReportsViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [activeTab, setActiveTab] = useState<string>("profit")
  const [preset, setPreset] = useState<DateRangePreset>(initialPreset)
  const [startDate, setStartDate] = useState<string>(initialData.startDate)
  const [endDate, setEndDate] = useState<string>(initialData.endDate)

  // Navigate when date range changes
  const applyDateRange = (newPreset: DateRangePreset, start: string, end: string) => {
    setPreset(newPreset)
    setStartDate(start)
    setEndDate(end)

    const params = new URLSearchParams(searchParams.toString())
    params.set("preset", newPreset)
    params.set("startDate", start)
    params.set("endDate", end)
    router.push(`/reports?${params.toString()}`)
  }

  // Preset selection handler
  const handlePresetChange = (newPreset: DateRangePreset) => {
    if (newPreset === "custom") {
      setPreset("custom")
      return
    }
    // Calculate new dates based on preset
    const now = new Date()
    let s = startDate
    let e = endDate

    if (newPreset === "this_month") {
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, "0")
      s = `${year}-${month}-01`
      const lastDay = new Date(year, now.getMonth() + 1, 0).getDate()
      e = `${year}-${month}-${String(lastDay).padStart(2, "0")}`
    } else if (newPreset === "last_month") {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const year = prev.getFullYear()
      const month = String(prev.getMonth() + 1).padStart(2, "0")
      s = `${year}-${month}-01`
      const lastDay = new Date(year, prev.getMonth() + 1, 0).getDate()
      e = `${year}-${month}-${String(lastDay).padStart(2, "0")}`
    } else if (newPreset === "last_30_days") {
      const prev30 = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)
      s = prev30.toISOString().split("T")[0]
      e = now.toISOString().split("T")[0]
    } else if (newPreset === "this_year") {
      const year = now.getFullYear()
      s = `${year}-01-01`
      e = `${year}-12-31`
    }

    applyDateRange(newPreset, s, e)
  }

  const handleCustomDateChange = (start: string, end: string) => {
    setStartDate(start)
    setEndDate(end)
    if (start && end && start <= end) {
      applyDateRange("custom", start, end)
    }
  }

  // Handle CSV export for active tab
  const handleExportCSV = () => {
    let csvContent = ""
    let filename = ""

    if (activeTab === "profit") {
      csvContent = generateMonthlyProfitCSV(
        initialData.profitOverview.rows,
        initialData.profitOverview.totals
      )
      filename = `dairybook_profit_overview_${startDate}_to_${endDate}.csv`
    } else if (activeTab === "products") {
      csvContent = generateProductSalesCSV(
        initialData.productSales.rows,
        initialData.productSales.totals
      )
      filename = `dairybook_product_sales_${startDate}_to_${endDate}.csv`
    } else if (activeTab === "customers") {
      csvContent = generateCustomerSalesCSV(
        initialData.customerSales.rows,
        initialData.customerSales.totals
      )
      filename = `dairybook_customer_sales_${startDate}_to_${endDate}.csv`
    } else if (activeTab === "payment-modes") {
      csvContent = generatePaymentModeCSV(
        initialData.paymentModes.rows,
        initialData.paymentModes.totalAmount,
        initialData.paymentModes.totalCount
      )
      filename = `dairybook_payment_modes_${startDate}_to_${endDate}.csv`
    }

    if (!csvContent) {
      toast.error("No data available to export")
      return
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast.success("CSV export downloaded successfully")
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-6">
      {/* Date Filter & Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <ReportsDateFilter
          preset={preset}
          startDate={startDate}
          endDate={endDate}
          onPresetChange={handlePresetChange}
          onCustomDateChange={handleCustomDateChange}
        />

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="gap-1.5 shadow-xs text-xs font-semibold"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="gap-1.5 shadow-xs text-xs font-semibold"
          >
            <Printer className="size-3.5 text-muted-foreground" />
            <span>Print Report</span>
          </Button>
        </div>
      </div>

      {/* Printable Report Header (visible on paper/print only) */}
      <div className="hidden print:block mb-6 border-b pb-4">
        <h1 className="text-2xl font-bold">DairyBook Financial Statement & Sales Report</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Accounting Period: {startDate} to {endDate} • Generated IST
        </p>
      </div>

      {/* Report Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full h-auto p-1 bg-muted/60 print:hidden">
          <TabsTrigger value="profit" className="gap-2 text-xs py-2">
            <TrendingUp className="size-3.5" />
            <span>Monthly Profit</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2 text-xs py-2">
            <Package className="size-3.5" />
            <span>Product-wise Sales</span>
          </TabsTrigger>
          <TabsTrigger value="customers" className="gap-2 text-xs py-2">
            <Users className="size-3.5" />
            <span>Customer-wise Sales</span>
          </TabsTrigger>
          <TabsTrigger value="payment-modes" className="gap-2 text-xs py-2">
            <Wallet className="size-3.5" />
            <span>Payment Modes</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Profit Overview */}
        <TabsContent value="profit" className="space-y-6 focus-visible:outline-none">
          <ProfitOverviewReport
            rows={initialData.profitOverview.rows}
            totals={initialData.profitOverview.totals}
          />
        </TabsContent>

        {/* Tab 2: Product Sales */}
        <TabsContent value="products" className="space-y-6 focus-visible:outline-none">
          <ProductSalesReport
            rows={initialData.productSales.rows}
            totals={initialData.productSales.totals}
          />
        </TabsContent>

        {/* Tab 3: Customer Sales */}
        <TabsContent value="customers" className="space-y-6 focus-visible:outline-none">
          <CustomerSalesReport
            rows={initialData.customerSales.rows}
            totals={initialData.customerSales.totals}
          />
        </TabsContent>

        {/* Tab 4: Payment Modes */}
        <TabsContent value="payment-modes" className="space-y-6 focus-visible:outline-none">
          <PaymentModeReport
            rows={initialData.paymentModes.rows}
            totalAmount={initialData.paymentModes.totalAmount}
            totalCount={initialData.paymentModes.totalCount}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
