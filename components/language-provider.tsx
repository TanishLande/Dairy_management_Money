"use client"

import * as React from "react"
import { translations, type Language, type TranslationKey } from "@/lib/i18n/translations"

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
  t: (key: TranslationKey, fallback?: string) => string
}

const LanguageContext = React.createContext<LanguageContextType | undefined>(undefined)

const STORAGE_KEY = "dairybook_lang"

const listeners = new Set<() => void>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  if (typeof window !== "undefined") {
    window.addEventListener("storage", callback)
  }
  return () => {
    listeners.delete(callback)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", callback)
    }
  }
}

function getSnapshot(): Language {
  if (typeof window === "undefined") return "en"
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === "mr" ? "mr" : "en"
  } catch {
    return "en"
  }
}

function getServerSnapshot(): Language {
  return "en"
}

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setLanguage = React.useCallback((lang: Language) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
      document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=31536000; SameSite=Lax`
      if (typeof document !== "undefined") {
        document.documentElement.lang = lang
      }
      notify()
    } catch {
      // localStorage may fail in private mode
    }
  }, [])

  const toggleLanguage = React.useCallback(() => {
    const nextLang = language === "en" ? "mr" : "en"
    setLanguage(nextLang)
  }, [language, setLanguage])

  const t = React.useCallback(
    (key: TranslationKey, fallback?: string): string => {
      const langDict = translations[language] || translations.en
      return langDict[key] || fallback || translations.en[key] || key
    },
    [language]
  )

  const value = React.useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, setLanguage, toggleLanguage, t]
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = React.useContext(LanguageContext)
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
