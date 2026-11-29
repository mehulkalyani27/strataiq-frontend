import { create } from 'zustand'
import type { AreaUnit, Currency, Locale } from '../types/showcase'

interface PreferencesState {
  locale: Locale
  currency: Currency
  areaUnit: AreaUnit
  setLocale: (locale: Locale) => void
  setCurrency: (currency: Currency) => void
  setAreaUnit: (unit: AreaUnit) => void
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  locale: 'en',
  currency: 'AED',
  areaUnit: 'sqm',
  setLocale: (locale) => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    set({ locale })
  },
  setCurrency: (currency) => set({ currency }),
  setAreaUnit: (areaUnit) => set({ areaUnit }),
}))
