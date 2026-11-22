import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface PageSkeletonProps {
  cardsCount?: number
  hasTable?: boolean
  className?: string
}

export function LoadingSkeleton({
  cardsCount = 4,
  hasTable = true,
  className,
}: PageSkeletonProps) {
  return (
    <div className={cn("space-y-6 animate-pulse", className)}>
      {/* Header Skeleton */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 rounded-md" />
          <Skeleton className="h-4 w-72 rounded-md" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>

      {/* Stat Cards Skeleton */}
      {cardsCount > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: cardsCount }).map((_, i) => (
            <Card key={i} className="border-border/60">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="size-8 rounded-lg" />
                </div>
                <Skeleton className="h-7 w-32 rounded-md" />
                <Skeleton className="h-3 w-40 rounded-md" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Table / Content Skeleton */}
      {hasTable && (
        <Card className="border-border/60">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-9 w-48 rounded-md" />
            </div>
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-2 border-b last:border-b-0">
                  <Skeleton className="h-4 w-1/4 rounded-md" />
                  <Skeleton className="h-4 w-1/4 rounded-md" />
                  <Skeleton className="h-4 w-1/6 rounded-md" />
                  <Skeleton className="h-4 w-1/6 rounded-md" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
