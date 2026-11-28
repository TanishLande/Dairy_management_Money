"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  ArrowLeft,
  Edit,
  UserCheck,
  UserX,
  Phone,
  MapPin,
  Languages,
  Banknote,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CustomerFormSheet } from "./customer-form-sheet"
import { PaymentDialog } from "@/components/khata/payment-dialog"
import { monthKeyIST } from "@/lib/dates"
import { toggleCustomerActiveAction } from "@/server/actions/customers"
import type { CustomerWithBalance } from "@/server/queries/customers"

interface CustomerDetailHeaderProps {
  customer: CustomerWithBalance
}

export function CustomerDetailHeader({ customer }: CustomerDetailHeaderProps) {
  const router = useRouter()
  const [isSheetOpen, setIsSheetOpen] = React.useState(false)
  const [isActive, setIsActive] = React.useState(customer.isActive)
  const [isPending, startTransition] = React.useTransition()

  const langLabels: Record<string, string> = {
    en: "English",
    hi: "हिंदी",
    mr: "मराठी",
  }

  function handleToggleStatus() {
    const nextStatus = !isActive
    startTransition(async () => {
      setIsActive(nextStatus)
      const res = await toggleCustomerActiveAction(customer.id, nextStatus)
      if (res.ok) {
        toast.success(
          nextStatus
            ? `Customer "${customer.name}" activated`
            : `Customer "${customer.name}" deactivated`
        )
        router.refresh()
      } else {
        setIsActive(customer.isActive)
        toast.error(res.error)
      }
    })
  }

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-border/60 pb-6 pt-1 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="h-7 px-2 -ml-2 text-muted-foreground">
              <Link href="/customers">
                <ArrowLeft className="size-4 mr-1" />
                <span>Customers</span>
              </Link>
            </Button>
            <span className="text-muted-foreground/60">•</span>
            <Badge
              variant={isActive ? "default" : "secondary"}
              className={
                isActive
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                  : "bg-slate-200 dark:bg-slate-800 text-muted-foreground"
              }
            >
              {isActive ? "Active Account" : "Inactive / Deactivated"}
            </Badge>
            <Badge variant="outline" className="text-xs">
              <Languages className="size-3 mr-1" />
              {langLabels[customer.language] || customer.language}
            </Badge>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {customer.name}
            </h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1 font-medium">
                <Phone className="size-3.5" />
                {customer.phone}
              </span>
              {customer.area && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {customer.area}, {customer.city || "Pune"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            size="sm"
            className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          >
            <Link href={`/monthly-khata/${customer.id}?month=${monthKeyIST()}`}>
              <FileText className="size-3.5" />
              <span>Khata Statement (खातावही)</span>
            </Link>
          </Button>

          <PaymentDialog
            customerId={customer.id}
            customerName={customer.name}
            monthKey={monthKeyIST()}
            pendingBalancePaise={customer.pendingBalance > 0 ? customer.pendingBalance : 0}
            onSuccess={() => router.refresh()}
            trigger={
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 cursor-pointer shadow-2xs"
                title="Record / Settle payment"
              >
                <Banknote className="size-3.5 text-emerald-600" />
                <span>{customer.paidThisMonth > 0 ? "+ Add" : "+ Settle"}</span>
              </Button>
            }
          />

          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsSheetOpen(true)}
            className="gap-1.5 font-medium"
          >
            <Edit className="size-3.5" />
            <span>Edit Profile</span>
          </Button>

          <Button
            size="sm"
            variant={isActive ? "outline" : "default"}
            disabled={isPending}
            onClick={handleToggleStatus}
            className={`gap-1.5 ${
              isActive
                ? "hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {isActive ? (
              <>
                <UserX className="size-3.5" />
                <span>Deactivate</span>
              </>
            ) : (
              <>
                <UserCheck className="size-3.5" />
                <span>Activate</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <CustomerFormSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        customer={customer}
        onSuccess={() => router.refresh()}
      />
    </>
  )
}
