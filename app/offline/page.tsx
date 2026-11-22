"use client"

import { WifiOff, RefreshCw, AlertTriangle, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function OfflinePage() {
  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload()
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg border-muted">
        <CardHeader className="text-center space-y-3 pb-4">
          <div className="mx-auto size-16 rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center justify-center">
            <WifiOff className="size-8" />
          </div>
          <div>
            <Badge variant="outline" className="text-rose-600 border-rose-300 text-xs mb-1.5">
              No Internet Connection
            </Badge>
            <CardTitle className="text-xl font-bold tracking-tight">
              You Are Currently Offline
            </CardTitle>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            DairyBook is a real-time system and requires an active network connection to synchronize daily orders, calculate customer khata balances, and record payments.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-muted/40 border space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <AlertTriangle className="size-3.5 text-amber-600" />
              <span>While Offline:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-muted-foreground text-[11px]">
              <li>Daily order entries cannot be submitted without an internet connection.</li>
              <li>Payment records and month closures are paused to prevent conflicts.</li>
              <li>Your previous database records are completely safe in cloud storage.</li>
            </ul>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
            <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
            <span>Once reconnected, all transactions will resume immediately.</span>
          </div>
        </CardContent>

        <CardFooter className="pt-2">
          <Button onClick={handleRetry} className="w-full gap-2 font-semibold shadow-xs">
            <RefreshCw className="size-4" />
            <span>Retry Connection</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
