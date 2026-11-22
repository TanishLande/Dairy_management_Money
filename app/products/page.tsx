import { getProducts } from "@/server/queries/products"
import { PageHeader } from "@/components/page-header"
import { ProductsTable } from "@/components/products/products-table"
import { Badge } from "@/components/ui/badge"

export default async function ProductsPage() {
  const productList = await getProducts(true)
  const activeCount = productList.filter((p) => p.isActive).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dairy Products & Rates"
        description="Manage dairy products, standard selling rates, units, and display order in daily order entry"
        badge={
          <Badge variant="secondary" className="font-semibold text-xs">
            {activeCount} Active / {productList.length} Total
          </Badge>
        }
      />

      <ProductsTable initialProducts={productList} />
    </div>
  )
}
