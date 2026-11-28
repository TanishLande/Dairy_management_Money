import { Suspense } from "react"
import { getCustomers } from "@/server/queries/customers"
import { PageHeader } from "@/components/page-header"
import { CustomersTable } from "@/components/customers/customers-table"
import { Badge } from "@/components/ui/badge"

function CustomersTableSkeleton() {
  return (
    <div className="rounded-xl border border-border/50 bg-card/40 p-5 space-y-4 animate-pulse">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div className="h-10 w-72 rounded bg-muted/60" />
        <div className="flex gap-2">
          <div className="h-10 w-28 rounded bg-muted/50" />
          <div className="h-10 w-32 rounded bg-muted/50" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-12 w-full rounded bg-muted/30" />
        ))}
      </div>
    </div>
  )
}

async function CustomersStream() {
  const customerList = await getCustomers()
  return <CustomersTable initialCustomers={customerList} />
}

export default function CustomersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Directory"
        description="Manage customer profiles, daily milk delivery subscriptions, and monthly khata balances"
        badge={
          <Badge variant="secondary" className="font-semibold text-xs">
            Customer Directory
          </Badge>
        }
      />

      <Suspense fallback={<CustomersTableSkeleton />}>
        <CustomersStream />
      </Suspense>
    </div>
  )
}
