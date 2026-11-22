"use client"

import * as React from "react"
import { Languages } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface LanguageSwitcherProps {
  className?: string
  variant?: "pill" | "icon" | "button"
}

export function LanguageSwitcher({
  className,
  variant = "pill",
}: LanguageSwitcherProps) {
  const { language, toggleLanguage, setLanguage } = useLanguage()

  if (variant === "icon") {
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleLanguage}
        className={cn("size-9", className)}
        title={language === "en" ? "मराठी मध्ये बदला" : "Switch to English"}
        aria-label="Toggle Language"
      >
        <Languages className="size-4" />
      </Button>
    )
  }

  if (variant === "button") {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={toggleLanguage}
        className={cn("gap-1.5 text-xs font-semibold h-8", className)}
      >
        <Languages className="size-3.5 text-primary" />
        <span>{language === "en" ? "मराठी" : "English"}</span>
      </Button>
    )
  }

  // Default "pill" switcher (EN | मराठी)
  return (
    <div
      role="group"
      aria-label="Language selection"
      className={cn(
        "inline-flex items-center rounded-full border border-border/80 bg-muted/60 p-0.5 text-xs font-semibold shadow-2xs",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={cn(
          "rounded-full px-2.5 py-1 transition-all duration-150 cursor-pointer text-[11px]",
          language === "en"
            ? "bg-primary text-primary-foreground shadow-xs font-bold"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage("mr")}
        className={cn(
          "rounded-full px-2.5 py-1 transition-all duration-150 cursor-pointer text-[11px]",
          language === "mr"
            ? "bg-primary text-primary-foreground shadow-xs font-bold"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        मराठी
      </button>
    </div>
  )
}
