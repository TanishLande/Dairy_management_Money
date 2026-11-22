"use client"

import { Calendar, Filter } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { type DateRangePreset } from "@/lib/reports"

interface ReportsDateFilterProps {
  preset: DateRangePreset
  startDate: string
  endDate: string
  onPresetChange: (preset: DateRangePreset) => void
  onCustomDateChange: (start: string, end: string) => void
}

export function ReportsDateFilter({
  preset,
  startDate,
  endDate,
  onPresetChange,
  onCustomDateChange,
}: ReportsDateFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/40 rounded-xl border">
      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
        <Filter className="size-3.5 text-primary" />
        <span>Date Range:</span>
      </div>

      <Select
        value={preset}
        onValueChange={(val) => onPresetChange(val as DateRangePreset)}
      >
        <SelectTrigger className="w-[160px] h-9 text-xs bg-background">
          <SelectValue placeholder="Select Range" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="this_month">This Month</SelectItem>
          <SelectItem value="last_month">Last Month</SelectItem>
          <SelectItem value="last_30_days">Last 30 Days</SelectItem>
          <SelectItem value="this_year">This Year</SelectItem>
          <SelectItem value="custom">Custom Range</SelectItem>
        </SelectContent>
      </Select>

      {preset === "custom" && (
        <div className="flex items-center gap-2 text-xs">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => onCustomDateChange(e.target.value, endDate)}
            className="h-9 w-36 text-xs bg-background"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => onCustomDateChange(startDate, e.target.value)}
            className="h-9 w-36 text-xs bg-background"
          />
        </div>
      )}

      {preset !== "custom" && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-background/80 px-2.5 py-1.5 rounded-md border font-mono">
          <Calendar className="size-3" />
          <span>
            {startDate} to {endDate}
          </span>
        </div>
      )}
    </div>
  )
}
