"use client"

import * as React from "react"
import Link from "next/link"
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  type ColumnDef,
  type SortingState,
  flexRender,
} from "@tanstack/react-table"
import {
  Search,
  Plus,
  ArrowUpDown,
  MoreHorizontal,
  Eye,
  Edit,
  UserCheck,
  UserX,
  Phone,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatINR } from "@/lib/money"
import { toggleCustomerActiveAction } from "@/server/actions/customers"
import { CustomerFormSheet } from "./customer-form-sheet"
import { toast } from "sonner"
import type { CustomerWithBalance } from "@/server/queries/customers"

interface CustomersTableProps {
  initialCustomers: CustomerWithBalance[]
}

export function CustomersTable({ initialCustomers }: CustomersTableProps) {
  const [data, setData] = React.useState<CustomerWithBalance[]>(initialCustomers)
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "name", desc: false },
  ])
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "inactive">("active")
  const [, startTransition] = React.useTransition()

  // Sheet state
  const [isSheetOpen, setIsSheetOpen] = React.useState(false)
  const [editingCustomer, setEditingCustomer] = React.useState<CustomerWithBalance | null>(null)

  React.useEffect(() => {
    setData(initialCustomers)
  }, [initialCustomers])

  // Filter by status first
  const filteredData = React.useMemo(() => {
    if (statusFilter === "all") return data
    if (statusFilter === "active") return data.filter((c) => c.isActive)
    return data.filter((c) => !c.isActive)
  }, [data, statusFilter])

  function handleToggleActive(customer: CustomerWithBalance) {
    const nextStatus = !customer.isActive
    startTransition(async () => {
      // Optimistic update
      setData((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, isActive: nextStatus } : c))
      )

      const res = await toggleCustomerActiveAction(customer.id, nextStatus)
      if (res.ok) {
        toast.success(
          nextStatus
            ? `Customer "${customer.name}" activated`
            : `Customer "${customer.name}" deactivated`
        )
      } else {
        toast.error(res.error)
        // Rollback
        setData((prev) =>
          prev.map((c) => (c.id === customer.id ? { ...c, isActive: customer.isActive } : c))
        )
      }
    })
  }

  const columns = React.useMemo<ColumnDef<CustomerWithBalance>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-3 h-8 font-semibold"
          >
            Customer
            <ArrowUpDown className="ml-2 size-3.5" />
          </Button>
        ),
        cell: ({ row }) => {
          const c = row.original
          return (
            <div className="flex flex-col">
              <Link
                href={`/customers/${c.id}`}
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {c.name}
              </Link>
              {(c.area || c.city) && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                  <MapPin className="size-3" />
                  {c.area ? `${c.area}, ${c.city || "Pune"}` : c.city}
                </span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 text-sm font-medium">
            <Phone className="size-3.5 text-muted-foreground" />
            <span>{row.original.phone}</span>
          </div>
        ),
      },
      {
        accessorKey: "pendingBalance",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-3 h-8 font-semibold"
          >
            Pending Due
            <ArrowUpDown className="ml-2 size-3.5" />
          </Button>
        ),
        cell: ({ row }) => {
          const bal = row.original.pendingBalance
          const hasDues = bal > 0
          return (
            <div className="flex flex-col">
              <span
                className={`font-bold text-sm ${
                  hasDues
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {formatINR(bal)}
              </span>
              {bal === 0 && (
                <span className="text-[10px] text-muted-foreground">Settled</span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: "language",
        header: "Lang",
        cell: ({ row }) => {
          const lang = row.original.language
          const labels: Record<string, string> = {
            en: "EN",
            hi: "हिंदी",
            mr: "मराठी",
          }
          return (
            <Badge variant="outline" className="text-xs px-1.5 py-0">
              {labels[lang] || lang}
            </Badge>
          )
        },
      },
      {
        accessorKey: "isActive",
        header: "Status",
        cell: ({ row }) => {
          const active = row.original.isActive
          return (
            <Badge
              variant={active ? "default" : "secondary"}
              className={
                active
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                  : "bg-slate-200 dark:bg-slate-800 text-muted-foreground"
              }
            >
              {active ? "Active" : "Inactive"}
            </Badge>
          )
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const c = row.original
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" className="size-8">
                    <MoreHorizontal className="size-4" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Customer Actions</DropdownMenuLabel>
                <DropdownMenuItem
                  render={<Link href={`/customers/${c.id}`} />}
                  className="cursor-pointer"
                >
                  <Eye className="size-4 mr-2" />
                  <span>View Profile & Khata</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setEditingCustomer(c)
                    setIsSheetOpen(true)
                  }}
                  className="cursor-pointer"
                >
                  <Edit className="size-4 mr-2" />
                  <span>Edit Details</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleToggleActive(c)}
                  className={`cursor-pointer ${
                    c.isActive ? "text-rose-600 focus:text-rose-600" : "text-emerald-600"
                  }`}
                >
                  {c.isActive ? (
                    <>
                      <UserX className="size-4 mr-2" />
                      <span>Deactivate Customer</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="size-4 mr-2" />
                      <span>Activate Customer</span>
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    []
  )

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: (row, _columnId, filterValue) => {
      const q = String(filterValue).toLowerCase().trim()
      const c = row.original
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (Boolean(c.area) && c.area!.toLowerCase().includes(q)) ||
        (Boolean(c.city) && c.city!.toLowerCase().includes(q))
      )
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  })

  return (
    <div className="space-y-4">
      {/* Search & Filters Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, area..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val as "all" | "active" | "inactive")
            }}
          >
            <SelectTrigger className="w-32 h-9 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active ({data.filter((c) => c.isActive).length})</SelectItem>
              <SelectItem value="inactive">Inactive ({data.filter((c) => !c.isActive).length})</SelectItem>
              <SelectItem value="all">All ({data.length})</SelectItem>
            </SelectContent>
          </Select>

          <Button
            size="sm"
            onClick={() => {
              setEditingCustomer(null)
              setIsSheetOpen(true)
            }}
            className="h-9 gap-1.5 shadow-xs font-semibold"
          >
            <Plus className="size-4" />
            <span>Add Customer</span>
          </Button>
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="text-xs uppercase font-bold tracking-wider">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-muted/30 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-28 text-center text-muted-foreground">
                  No customers found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border/60 bg-muted/20 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(val) => {
                if (val) table.setPageSize(Number(val))
              }}
            >
              <SelectTrigger className="h-7 w-16 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <span className="hidden sm:inline">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-7 px-2.5 text-xs"
            >
              <ChevronLeft className="size-3.5 mr-1" />
              <span>Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-7 px-2.5 text-xs"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>

      {/* Customer Form Sheet */}
      <CustomerFormSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        customer={editingCustomer}
      />
    </div>
  )
}
