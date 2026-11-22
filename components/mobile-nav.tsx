"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Milk, Menu, LogOut } from "lucide-react"
import { cn } from "@/lib/utils"
import { navigationItems } from "@/lib/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useLanguage } from "@/components/language-provider"
import { logoutAction } from "@/server/actions/auth"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export function MobileNav() {
  const pathname = usePathname()
  const { t } = useLanguage()
  const [open, setOpen] = React.useState(false)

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

  const primaryTabs = navigationItems.filter((item) => item.mobileTab)
  const isMoreActive = !primaryTabs.some(
    (t) => pathname === t.href || (t.href !== "/" && pathname.startsWith(t.href))
  )

  return (
    <>
      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border/80 bg-background/95 px-4 backdrop-blur-md lg:hidden print:hidden">
        <Link href="/" className="flex items-center gap-2 font-bold text-base text-primary">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Milk className="size-4" />
          </div>
          <span className="font-extrabold tracking-tight text-foreground">{t("appName")}</span>
        </Link>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border/80 bg-card/95 px-2 backdrop-blur-md lg:hidden shadow-lg pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        {primaryTabs.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href))
          const Icon = item.icon
          const fullTitle = getTranslatedTitle(item.href, item.title)
          const shortTitle = fullTitle
            .replace("Daily ", "")
            .replace("Monthly ", "")
            .replace("दैनंदिन ", "")
            .replace("दैनिक ", "")
            .replace("मासिक ", "")

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center py-1 min-h-[48px] rounded-lg transition-colors text-xs font-medium",
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-transform",
                  isActive ? "bg-primary/10 scale-105" : ""
                )}
              >
                <Icon className={cn("size-4.5", isActive ? "text-primary" : "")} />
              </div>
              <span className="truncate max-w-[68px] text-[10px] leading-tight mt-0.5">
                {shortTitle}
              </span>
            </Link>
          )
        })}

        {/* More Drawer Sheet */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className={cn(
              "flex flex-1 flex-col items-center justify-center py-1 min-h-[48px] rounded-lg transition-colors text-xs font-medium cursor-pointer",
              isMoreActive
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
            aria-label="Open menu"
          >
            <div
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-transform",
                isMoreActive ? "bg-primary/10 scale-105" : ""
              )}
            >
              <Menu className={cn("size-4.5", isMoreActive ? "text-primary" : "")} />
            </div>
            <span className="truncate max-w-[68px] text-[10px] leading-tight mt-0.5">
              {t("more")}
            </span>
          </SheetTrigger>

          <SheetContent side="bottom" className="max-h-[85vh] rounded-t-2xl px-4 pb-8 pt-4">
            <SheetHeader className="pb-3 text-left">
              <SheetTitle className="text-base font-bold flex items-center justify-between">
                <span>{t("allSections")}</span>
                <LanguageSwitcher />
              </SheetTitle>
            </SheetHeader>

            <div className="grid grid-cols-2 gap-2 overflow-y-auto max-h-[60vh] py-2">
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
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 transition-colors min-h-[52px]",
                      isActive
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "border-border/60 bg-card hover:bg-muted text-foreground"
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{title}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
            <div className="pt-3 border-t mt-2">
              <button
                type="button"
                onClick={() => logoutAction()}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive p-3 font-semibold text-xs hover:bg-destructive/20 transition-colors cursor-pointer"
              >
                <LogOut className="size-4" />
                <span>{t("logOutOfDairyBook")}</span>
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </>
  )
}
