"use client"

import { useState } from "react"
import { ShieldCheck, Search, Filter, Calendar, FileText } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDisplayDate } from "@/lib/dates"
import type { AuditLogEntry } from "@/server/queries/audit"

interface AuditLogsTableProps {
  logs: AuditLogEntry[]
}

function getActionBadgeVariant(action: string): "default" | "secondary" | "destructive" | "outline" {
  if (action.includes("DELETE") || action.includes("DEACTIVATE")) return "destructive"
  if (action.includes("CLOSE") || action.includes("SAVE")) return "default"
  if (action.includes("EDIT") || action.includes("UPDATE")) return "secondary"
  return "outline"
}

export function AuditLogsTable({ logs }: AuditLogsTableProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedAction, setSelectedAction] = useState<string>("ALL")

  const distinctActions = Array.from(new Set(logs.map((l) => l.action))).sort()

  const filteredLogs = logs.filter((log) => {
    const matchesAction = selectedAction === "ALL" || log.action === selectedAction
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      !term ||
      log.action.toLowerCase().includes(term) ||
      log.entity.toLowerCase().includes(term) ||
      (log.entityId && log.entityId.toLowerCase().includes(term)) ||
      (log.details && JSON.stringify(log.details).toLowerCase().includes(term))

    return matchesAction && matchesSearch
  })

  return (
    <Card className="shadow-xs overflow-hidden">
      <CardHeader className="border-b bg-muted/20 pb-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ShieldCheck className="size-4.5 text-primary" />
            <span>System Audit Trail</span>
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Immutable log of sensitive operations: month close/reopen, payment edits, customer deactivations, settings changes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Filter actions or details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-8 text-xs bg-background"
            />
          </div>

          <Select value={selectedAction} onValueChange={(val) => setSelectedAction(val || "ALL")}>
            <SelectTrigger className="w-40 h-8 text-xs bg-background">
              <Filter className="size-3 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="All Actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Actions ({logs.length})</SelectItem>
              {distinctActions.map((act) => (
                <SelectItem key={act} value={act}>
                  {act}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-bold text-xs w-44">Timestamp (IST)</TableHead>
                <TableHead className="font-bold text-xs w-48">Action</TableHead>
                <TableHead className="font-bold text-xs w-36">Entity Target</TableHead>
                <TableHead className="font-bold text-xs">Event Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-xs text-muted-foreground">
                    <FileText className="size-8 mx-auto mb-2 text-muted-foreground/40" />
                    <span>No audit entries matching filter criteria.</span>
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => {
                  const dateStr = log.createdAt instanceof Date ? log.createdAt.toISOString() : String(log.createdAt)
                  const timeFormatted = new Date(dateStr).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    timeZone: "Asia/Kolkata",
                  })
                  const dateFormatted = formatDisplayDate(dateStr.slice(0, 10))

                  return (
                    <TableRow key={log.id} className="hover:bg-muted/30">
                      <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="size-3 text-muted-foreground/70" />
                          <span>{dateFormatted}</span>
                          <span className="font-semibold text-foreground">{timeFormatted}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={getActionBadgeVariant(log.action)}
                          className="font-mono text-[10px] uppercase tracking-wider"
                        >
                          {log.action}
                        </Badge>
                      </TableCell>

                      <TableCell className="font-mono text-xs">
                        <span className="text-muted-foreground">{log.entity}</span>
                        {log.entityId && (
                          <span className="ml-1.5 text-foreground font-semibold truncate max-w-[120px] inline-block align-bottom" title={log.entityId}>
                            ({log.entityId.length > 12 ? `${log.entityId.slice(0, 8)}...` : log.entityId})
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {log.details ? (
                          <div className="max-w-xl truncate bg-muted/40 px-2 py-1 rounded border text-[11px]" title={JSON.stringify(log.details, null, 2)}>
                            {Object.entries(log.details).map(([k, v], idx) => (
                              <span key={k} className="mr-2.5">
                                <span className="font-semibold text-foreground">{k}:</span>{" "}
                                <span>{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                                {idx < Object.entries(log.details!).length - 1 ? "," : ""}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground/50">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
