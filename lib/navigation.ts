import {
  LayoutDashboard,
  ShoppingCart,
  BookOpen,
  Receipt,
  AlertCircle,
  Users,
  Package,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
  badge?: string | number
  description: string
  mobileTab?: boolean
}

export const navigationItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    description: "Daily overview, metrics & cash summary",
    mobileTab: true,
  },
  {
    title: "Daily Orders",
    href: "/daily-orders",
    icon: ShoppingCart,
    description: "Customer daily milk & dairy product entries",
    mobileTab: true,
  },
  {
    title: "Daily Ledger",
    href: "/daily-ledger",
    icon: BookOpen,
    description: "Stock purchases & daily cash/UPI/card collections",
    mobileTab: true,
  },
  {
    title: "Monthly Khata",
    href: "/monthly-khata",
    icon: Receipt,
    description: "Customer monthly ledgers & balance settlement",
    mobileTab: true,
  },
  {
    title: "Pending Dues",
    href: "/pending-dues",
    icon: AlertCircle,
    description: "Pending balances & automated payment reminders",
  },
  {
    title: "Customers",
    href: "/customers",
    icon: Users,
    description: "Customer registry, addresses & phone numbers",
  },
  {
    title: "Products",
    href: "/products",
    icon: Package,
    description: "Dairy items, rates, stock units & inventory",
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    description: "Sales analysis, collection breakdown & summaries",
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Dairy profile, messaging credentials & preferences",
  },
]
