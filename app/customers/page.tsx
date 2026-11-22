import { getCustomers } from "@/server/queries/customers"
import { PageHeader } from "@/components/page-header"
import { CustomersTable } from "@/components/customers/customers-table"
import { Badge } from "@/components/ui/badge"

export default async function CustomersPage() {
  const customerList = await getCustomers()
  const activeCount = customerList.filter((c) => c.isActive).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Directory"
        description="Manage customer profiles, daily milk delivery subscriptions, and monthly khata balances"
        badge={
          <Badge variant="secondary" className="font-semibold text-xs">
            {activeCount} Active / {customerList.length} Total
          </Badge>
        }
      />

      <CustomersTable initialCustomers={customerList} />
    </div>
  )
}
