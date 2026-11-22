import { notFound } from "next/navigation"
import Link from "next/link"
import { getCustomerById } from "@/server/queries/customers"
import { CustomerDetailHeader } from "@/components/customers/customer-detail-header"
import { CustomerSpecialRates } from "@/components/customers/customer-special-rates"
import { StatCard } from "@/components/stat-card"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatINR } from "@/lib/money"
import { formatDisplayDate } from "@/lib/dates"
import {
  User,
  Tag,
  ShoppingCart,
  Receipt,
  CreditCard,
  Bell,
  MapPin,
  Phone,
  Mail,
  Calendar,
  AlertCircle,
  FileText,
} from "lucide-react"

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function CustomerDetailPage({ params }: CustomerDetailPageProps) {
  const { id } = await params
  const detail = await getCustomerById(id)

  if (!detail) {
    notFound()
  }

  const { customer, specialRates, orders, khatas, payments, reminders } = detail

  return (
    <div className="space-y-6">
      <CustomerDetailHeader customer={customer} />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Billed This Month"
          value={formatINR(customer.billedThisMonth)}
          icon={Receipt}
          variant="primary"
          description="Sum of all daily deliveries in current month"
        />
        <StatCard
          title="Paid This Month"
          value={formatINR(customer.paidThisMonth)}
          icon={CreditCard}
          variant="success"
          description="Advances & collections received"
        />
        <StatCard
          title="Current Pending Due"
          value={formatINR(customer.pendingBalance)}
          icon={AlertCircle}
          variant={customer.pendingBalance > 0 ? "destructive" : "default"}
          description={
            customer.pendingBalance > 0
              ? "Carried balance + month dues pending"
              : "All dues fully settled"
          }
        />
      </div>

      {/* Detail Tabs */}
      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="grid grid-cols-3 sm:flex sm:flex-wrap h-auto p-1 bg-muted/60">
          <TabsTrigger value="profile" className="gap-1.5 py-2 text-xs sm:text-sm">
            <User className="size-3.5" />
            <span>Profile</span>
          </TabsTrigger>
          <TabsTrigger value="special-rates" className="gap-1.5 py-2 text-xs sm:text-sm">
            <Tag className="size-3.5" />
            <span>Special Rates ({specialRates.filter((r) => r.specialRate !== null).length})</span>
          </TabsTrigger>
          <TabsTrigger value="orders" className="gap-1.5 py-2 text-xs sm:text-sm">
            <ShoppingCart className="size-3.5" />
            <span>Orders ({orders.length})</span>
          </TabsTrigger>
          <TabsTrigger value="khata" className="gap-1.5 py-2 text-xs sm:text-sm">
            <Receipt className="size-3.5" />
            <span>Khata History ({khatas.length})</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5 py-2 text-xs sm:text-sm">
            <CreditCard className="size-3.5" />
            <span>Payments ({payments.length})</span>
          </TabsTrigger>
          <TabsTrigger value="reminders" className="gap-1.5 py-2 text-xs sm:text-sm">
            <Bell className="size-3.5" />
            <span>Reminders ({reminders.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Profile */}
        <TabsContent value="profile" className="space-y-4">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="shadow-xs">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="size-4 text-primary" />
                  <span>Customer & Contact Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3.5 text-sm">
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Full Name:</span>
                  <span className="font-semibold text-foreground">{customer.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Phone className="size-3.5" /> Primary Phone:
                  </span>
                  <span className="font-semibold text-foreground">{customer.phone}</span>
                </div>
                {customer.alternatePhone && (
                  <div className="flex justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">Alternate Phone:</span>
                    <span className="font-medium text-foreground">{customer.alternatePhone}</span>
                  </div>
                )}
                {customer.email && (
                  <div className="flex justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Mail className="size-3.5" /> Email:
                    </span>
                    <span className="font-medium text-foreground">{customer.email}</span>
                  </div>
                )}
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Preferred Language:</span>
                  <span className="font-semibold text-foreground uppercase">{customer.language}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Initial Opening Balance:</span>
                  <span className="font-semibold text-foreground">
                    {formatINR(customer.openingBalance)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="size-3.5" /> Registered Date:
                  </span>
                  <span className="font-medium text-muted-foreground">
                    {formatDisplayDate(customer.createdAt.toISOString().slice(0, 10))}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-xs">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="size-4 text-primary" />
                  <span>Delivery Address & Delivery Notes</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-sm">
                <div>
                  <span className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
                    Address:
                  </span>
                  <p className="font-medium text-foreground leading-relaxed">
                    {[
                      customer.addressLine1,
                      customer.addressLine2,
                      customer.area,
                      customer.city,
                      customer.pincode ? `PIN: ${customer.pincode}` : null,
                    ]
                      .filter(Boolean)
                      .join(", ") || "No street address provided"}
                  </p>
                </div>

                <div className="pt-2 border-t border-border/60">
                  <span className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1.5 mb-1.5">
                    <FileText className="size-3.5" />
                    <span>Special Instructions & Delivery Notes:</span>
                  </span>
                  <div className="rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-foreground">
                    {customer.notes || "No special instructions noted for this customer."}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Special Rates */}
        <TabsContent value="special-rates">
          <CustomerSpecialRates customerId={customer.id} rates={specialRates} />
        </TabsContent>

        {/* Tab 3: Orders */}
        <TabsContent value="orders">
          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Daily Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No orders recorded for this customer yet.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="font-bold text-xs uppercase">Date</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Products & Quantities</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Order Bill</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((ord) => (
                        <TableRow key={ord.id} className="hover:bg-muted/30">
                          <TableCell className="font-semibold text-sm whitespace-nowrap">
                            {formatDisplayDate(ord.date, { includeDayOfWeek: true })}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1.5">
                              {ord.items.map((item) => (
                                <Badge key={item.id} variant="outline" className="text-xs font-normal">
                                  {item.productName}: <b>{item.quantity} {item.unit}</b> (@ {formatINR(item.rateAtTime)})
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-bold text-foreground">
                            {formatINR(ord.totalAmount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Khata History */}
        <TabsContent value="khata">
          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Monthly Khata Statements</CardTitle>
            </CardHeader>
            <CardContent>
              {khatas.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No monthly khata records found.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="font-bold text-xs uppercase">Month</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Opening</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Billed</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Paid</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Closing Due</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-center">Status</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right pr-4">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {khatas.map((kh) => (
                        <TableRow key={kh.id} className="hover:bg-muted/30">
                          <TableCell className="font-bold text-sm">{kh.month}</TableCell>
                          <TableCell className="text-right text-muted-foreground text-sm">
                            {formatINR(kh.openingBalance)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-foreground text-sm">
                            {formatINR(kh.totalBilled)}
                          </TableCell>
                          <TableCell className="text-right text-emerald-600 dark:text-emerald-400 font-medium text-sm">
                            {formatINR(kh.totalPaid)}
                          </TableCell>
                          <TableCell className="text-right font-bold text-sm text-rose-600 dark:text-rose-400">
                            {formatINR(kh.closingBalance)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={kh.status === "SETTLED" ? "default" : "outline"}
                              className={
                                kh.status === "SETTLED"
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : "text-amber-700 bg-amber-50 dark:bg-amber-950/40"
                              }
                            >
                              {kh.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right pr-4">
                            <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
                              <Link href={`/monthly-khata/${customer.id}?month=${kh.month}`}>
                                Statement
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Payments */}
        <TabsContent value="payments">
          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Payment Transactions Log</CardTitle>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No payment entries recorded yet.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="font-bold text-xs uppercase">Date</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Mode</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Reference / Notes</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Amount Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((p) => (
                        <TableRow key={p.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-sm whitespace-nowrap">
                            {formatDisplayDate(p.date)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-semibold text-xs">
                              {p.mode}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {p.reference ? `Ref: ${p.reference}` : p.notes || "—"}
                          </TableCell>
                          <TableCell className="text-right font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            {formatINR(p.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Reminders */}
        <TabsContent value="reminders">
          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Payment Reminder Delivery Logs</CardTitle>
            </CardHeader>
            <CardContent>
              {reminders.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No automated payment reminders have been sent to this customer.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="font-bold text-xs uppercase">Sent Date</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Channel</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Amount Due</TableHead>
                        <TableHead className="font-bold text-xs uppercase">Message Content</TableHead>
                        <TableHead className="font-bold text-xs uppercase text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reminders.map((r) => (
                        <TableRow key={r.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-xs whitespace-nowrap">
                            {formatDisplayDate(r.sentAt.toISOString().slice(0, 10))}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs font-semibold">
                              {r.channel}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-bold text-sm">
                            {formatINR(r.amountDue)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {r.message}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={r.status === "SENT" ? "default" : "destructive"}
                              className={
                                r.status === "SENT"
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : ""
                              }
                            >
                              {r.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
