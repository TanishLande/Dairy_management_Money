"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Milk, LogOut } from "lucide-react"
import { cn } from "@/lib/utils"
import { navigationItems } from "@/lib/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useLanguage } from "@/components/language-provider"
import { logoutAction } from "@/server/actions/auth"

export function AppSidebar() {
  const pathname = usePathname()
  const { t } = useLanguage()

  const getTranslatedTitle = (href: string, fallback: string) => {
    switch (href) {
      case "/":
        return t("dashboard")
      case "/daily-orders":
        return t("dailyOrders")
      case "/daily-ledger":
        return t("dailyLedger")
      case "/monthly-khata":
        return t("monthlyKhata")
      case "/pending-dues":
        return t("pendingDues")
      case "/customers":
        return t("customers")
      case "/products":
        return t("products")
      case "/reports":
        return t("reports")
      case "/settings":
        return t("settings")
      default:
        return fallback
    }
  }

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 bg-card border-r border-border/80 print:hidden">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border/60">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Milk className="size-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="leading-tight text-foreground font-bold tracking-tight truncate">
              {t("appName")}
            </span>
            <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider truncate">
              {t("appSubtitle")}
            </span>
          </div>
        </Link>
        <ThemeToggle />
      </div>

      {/* Language Switcher Bar */}
      <div className="px-4 py-2 border-b border-border/40 flex items-center justify-between bg-muted/20">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t("switchLanguage")}
        </span>
        <LanguageSwitcher />
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
          {t("operationsAndLedger")}
        </div>
        {navigationItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href))
          const Icon = item.icon
          const title = getTranslatedTitle(item.href, item.title)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isActive
                    ? "text-primary-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              <span className="truncate">{title}</span>
              {item.badge && (
                <span
                  className={cn(
                    "ml-auto text-xs px-1.5 py-0.5 rounded-full font-semibold",
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {/* Footer Profile / Status */}
      <div className="p-4 border-t border-border/60">
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
            DB
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{t("dairyOwner")}</p>
            <p className="truncate text-[10px] text-muted-foreground">{t("adminSession")}</p>
          </div>
          <button
            type="button"
            onClick={() => logoutAction()}
            title={t("logOut")}
            className="text-muted-foreground hover:text-destructive p-1 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
