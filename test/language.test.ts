import { describe, it, expect } from "vitest"
import { translations, type TranslationKey } from "@/lib/i18n/translations"

describe("Language & Translations System (/lib/i18n/translations.ts)", () => {
  it("contains both English (en) and Marathi (mr) dictionaries", () => {
    expect(translations.en).toBeDefined()
    expect(translations.mr).toBeDefined()
  })

  it("has matching translation keys across English and Marathi dictionaries", () => {
    const enKeys = Object.keys(translations.en) as TranslationKey[]
    const mrKeys = Object.keys(translations.mr) as TranslationKey[]

    expect(enKeys.length).toBe(mrKeys.length)

    for (const key of enKeys) {
      expect(translations.mr[key]).toBeDefined()
      expect(typeof translations.mr[key]).toBe("string")
      expect(translations.mr[key].length).toBeGreaterThan(0)
    }
  })

  it("provides accurate Marathi translations for core navigation and actions", () => {
    expect(translations.mr.signInTo).toBe("डेअरीबुक मध्ये लॉगिन करा")
    expect(translations.mr.ownerEmail).toBe("मालकाचा ईमेल")
    expect(translations.mr.password).toBe("पासवर्ड")
    expect(translations.mr.dashboard).toBe("डॅशबोर्ड")
    expect(translations.mr.dailyOrders).toBe("दैनंदिन ऑर्डर्स")
    expect(translations.mr.dailyLedger).toBe("दैनिक हिशोब")
    expect(translations.mr.monthlyKhata).toBe("मासिक खातावही")
    expect(translations.mr.pendingDues).toBe("थकबाकी")
    expect(translations.mr.customers).toBe("ग्राहक")
    expect(translations.mr.products).toBe("उत्पादने")
    expect(translations.mr.reports).toBe("अहवाल")
    expect(translations.mr.settings).toBe("सेटिंग्ज")
  })
})
