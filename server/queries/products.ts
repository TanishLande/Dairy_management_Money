import { db } from "@/db"
import { products } from "@/db/schema"
import { eq, asc } from "drizzle-orm"

export type ProductItem = typeof products.$inferSelect

export async function getProducts(includeInactive = false): Promise<ProductItem[]> {
  try {
    if (includeInactive) {
      return await db
        .select()
        .from(products)
        .orderBy(asc(products.sortOrder), asc(products.name))
    }

    return await db
      .select()
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(asc(products.sortOrder), asc(products.name))
  } catch (error) {
    console.error("[getProducts] Query failed:", error)
    return []
  }
}

export async function getProductById(id: string): Promise<ProductItem | null> {
  try {
    const res = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1)

    return res[0] ?? null
  } catch (error) {
    console.error(`[getProductById] Query failed for id ${id}:`, error)
    return null
  }
}
