import * as React from "react"
import { LucideIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon?: LucideIcon
  trend?: {
    value: string | number
    isPositive?: boolean
    label?: string
  }
  variant?: "default" | "primary" | "warning" | "success" | "destructive"
  className?: string
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  variant = "default",
  className,
}: StatCardProps) {
  const variantStyles = {
    default: "border-border/80 hover:border-border",
    primary: "border-blue-500/30 bg-blue-50/30 dark:bg-blue-950/20",
    warning: "border-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20",
    success: "border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/20",
    destructive: "border-rose-500/30 bg-rose-50/30 dark:bg-rose-950/20",
  }

  const iconVariantStyles = {
    default: "bg-muted text-muted-foreground",
    primary: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    destructive: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  }

  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-all duration-200 shadow-xs",
        variantStyles[variant],
        className
      )}
    >
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {Icon && (
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg",
                iconVariantStyles[variant]
              )}
            >
              <Icon className="size-5" />
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {value}
          </span>
        </div>

        {(description || trend) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {trend && (
              <span
                className={cn(
                  "font-medium",
                  trend.isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                )}
              >
                {trend.isPositive ? "+" : ""}
                {trend.value}
              </span>
            )}
            {trend?.label && <span>{trend.label}</span>}
            {description && !trend && <span>{description}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
