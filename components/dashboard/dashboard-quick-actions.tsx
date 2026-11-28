"use client"

import Link from "next/link"
import { ShoppingCart, BookOpen, Send, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface DashboardQuickActionsProps {
  ordersCount: number
  hasLedgerEntry: boolean
  customersWithDuesCount: number
}

export function DashboardQuickActions({
  ordersCount,
  hasLedgerEntry,
  customersWithDuesCount,
}: DashboardQuickActionsProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {/* 1. Enter Today's Orders / Intake */}
      <Card className="hover:border-primary/50 transition-colors shadow-xs group">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 flex items-center justify-center shrink-0">
              <ShoppingCart className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">आजचा माल नोंदवा (Shop Intake)</span>
                {ordersCount > 0 ? (
                  <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200">
                    {ordersCount} नोंदवले
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200">
                    नोंद बाकी
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                आज दुकानात घेतलेले दूध व इतर माल नोंदवा
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="ghost" className="gap-1 text-primary group-hover:translate-x-0.5 transition-transform">
            <Link href="/daily-orders">
              <span>उघडा</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* 2. Enter Today's Ledger */}
      <Card className="hover:border-primary/50 transition-colors shadow-xs group">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 flex items-center justify-center shrink-0">
              <BookOpen className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">आजचा गल्ला व हिशोब (Daily Ledger)</span>
                {hasLedgerEntry ? (
                  <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200">
                    सेव्ह केले
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-200">
                    नोंद बाकी
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                आज आलेली रोख, ऑनलाईन UPI व खर्च नोंदवा
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="ghost" className="gap-1 text-primary group-hover:translate-x-0.5 transition-transform">
            <Link href="/daily-ledger">
              <span>उघडा</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* 3. Send Reminders */}
      <Card className="hover:border-primary/50 transition-colors shadow-xs group">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Send className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">थकबाकीदारांना मेसेज (Reminders)</span>
                {customersWithDuesCount > 0 && (
                  <Badge variant="outline" className="text-[10px] bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 font-mono">
                    {customersWithDuesCount} बाकीदार
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                बाकी असलेल्या सर्व ग्राहकांना WhatsApp मेसेज पाठवा
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="ghost" className="gap-1 text-primary group-hover:translate-x-0.5 transition-transform">
            <Link href="/pending-dues">
              <span>पाठवा</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
