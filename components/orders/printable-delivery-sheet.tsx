import * as React from "react"
import { formatDisplayDate } from "@/lib/dates"
import { formatINR } from "@/lib/money"
import type { DailyOrderProduct, DailyOrderCustomer } from "@/server/queries/orders"

interface DeliveryRow {
  customer: DailyOrderCustomer
  items: Array<{
    product: DailyOrderProduct
    quantity: number
  }>
  totalAmount: number // paise
}

interface PrintableDeliverySheetProps {
  date: string
  rows: DeliveryRow[]
  products: DailyOrderProduct[]
  grandTotal: number
}

export function PrintableDeliverySheet({
  date,
  rows,
  products,
  grandTotal,
}: PrintableDeliverySheetProps) {
  const activeRows = rows.filter((r) => r.items.length > 0)
  const displayDate = formatDisplayDate(date, { includeDayOfWeek: true })

  return (
    <div className="hidden print:block font-sans text-black p-6 bg-white max-w-full">
      {/* Print Header */}
      <div className="border-b-2 border-black pb-3 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight">DairyBook Delivery Sheet</h1>
            <p className="text-sm font-semibold text-gray-700 mt-0.5">
              Morning Delivery & Dispatch Run-Sheet • {displayDate}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase">Total Customers: {activeRows.length}</p>
            <p className="text-sm font-black">Day Total: {formatINR(grandTotal)}</p>
          </div>
        </div>
      </div>

      {/* Delivery Table */}
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b-2 border-black bg-gray-100">
            <th className="py-2 px-1 w-8 text-center">✓</th>
            <th className="py-2 px-2 font-bold uppercase">Customer</th>
            <th className="py-2 px-2 font-bold uppercase">Phone</th>
            <th className="py-2 px-2 font-bold uppercase">Area / Address</th>
            <th className="py-2 px-2 font-bold uppercase">Delivery Items (Qty)</th>
            <th className="py-2 px-2 font-bold uppercase text-right">Bill</th>
          </tr>
        </thead>
        <tbody>
          {activeRows.map((row, idx) => (
            <tr key={row.customer.id} className="border-b border-gray-300">
              <td className="py-2 px-1 text-center font-mono">
                <div className="size-4 border border-black inline-block" />
              </td>
              <td className="py-2 px-2 font-bold text-sm">
                {idx + 1}. {row.customer.name}
              </td>
              <td className="py-2 px-2 font-medium">
                {row.customer.phone}
              </td>
              <td className="py-2 px-2 text-gray-800">
                {row.customer.area || "Counter Delivery"}
              </td>
              <td className="py-2 px-2 font-bold">
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {row.items.map((item) => (
                    <span key={item.product.id}>
                      {item.product.name.split(" ")[0]}: <b>{item.quantity} {item.product.unit}</b>
                    </span>
                  ))}
                </div>
              </td>
              <td className="py-2 px-2 text-right font-black">
                {formatINR(row.totalAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Production Quantities Box at Bottom */}
      <div className="mt-6 pt-4 border-t-2 border-black flex justify-between items-end">
        <div>
          <h3 className="text-xs font-bold uppercase mb-1">Production Stock Summary:</h3>
          <div className="flex flex-wrap gap-4 text-xs font-medium">
            {products.map((p) => {
              const totalQ = rows.reduce((sum, r) => {
                const it = r.items.find((i) => i.product.id === p.id)
                return sum + (it ? it.quantity : 0)
              }, 0)
              if (totalQ === 0) return null
              return (
                <div key={p.id} className="border border-black px-2 py-1 rounded">
                  {p.name.split(" ")[0]}: <b>{totalQ} {p.unit}</b>
                </div>
              )
            })}
          </div>
        </div>

        <div className="text-right text-xs">
          <div className="border-b border-black w-48 mb-1" />
          <p className="font-bold">Delivery Person / Owner Signature</p>
        </div>
      </div>
    </div>
  )
}
