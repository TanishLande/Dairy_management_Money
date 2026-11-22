import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { monthKeyIST } from "@/lib/dates"
import { getMonthKhataData } from "@/server/queries/khata"
import { MonthlyKhataView } from "@/components/khata/monthly-khata-view"

interface MonthlyKhataPageProps {
  searchParams: Promise<{
    month?: string
  }>
}

export default async function MonthlyKhataPage({ searchParams }: MonthlyKhataPageProps) {
  const params = await searchParams
  const month = params.month || monthKeyIST()

  const payload = await getMonthKhataData(month)

  const [yearStr, monthStr] = month.split("-")
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]
  const monthName = monthNames[parseInt(monthStr, 10) - 1] || month
  const monthTitle = `${monthName} ${yearStr}`

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Customer Khata"
        description={`Customer ledger book, monthly billings, advance tracking & dues • ${monthTitle}`}
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary">
            Ledger Book
          </Badge>
        }
      />

      <MonthlyKhataView initialPayload={payload} />
    </div>
  )
}
