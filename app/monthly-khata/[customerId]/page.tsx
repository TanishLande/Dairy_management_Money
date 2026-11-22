import { notFound } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { monthKeyIST } from "@/lib/dates"
import { getCustomerKhataStatement } from "@/server/queries/khata"
import { CustomerStatementView } from "@/components/khata/customer-statement-view"

interface CustomerKhataDetailPageProps {
  params: Promise<{
    customerId: string
  }>
  searchParams: Promise<{
    month?: string
  }>
}

export default async function CustomerKhataDetailPage({
  params,
  searchParams,
}: CustomerKhataDetailPageProps) {
  const { customerId } = await params
  const sParams = await searchParams
  const month = sParams.month || monthKeyIST()

  const payload = await getCustomerKhataStatement(customerId, month)

  if (!payload) {
    notFound()
  }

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
        title={`Khata Statement: ${payload.customer.name}`}
        description={`Day-by-day delivery ledger, running balance & payments for ${monthTitle}`}
        badge={
          <Badge variant="outline" className="font-semibold text-xs border-primary/30 text-primary">
            Customer Statement
          </Badge>
        }
      />

      <CustomerStatementView payload={payload} />
    </div>
  )
}
