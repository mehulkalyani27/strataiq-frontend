import { create } from 'zustand'
import type { AreaUnit, Locale } from '../types/showcase'

interface PreferencesState {
  locale: Locale
  areaUnit: AreaUnit
  setLocale: (locale: Locale) => void
  setAreaUnit: (unit: AreaUnit) => void
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  locale: 'en',
  areaUnit: 'sqm',
  setLocale: (locale) => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    set({ locale })
  },
  setAreaUnit: (areaUnit) => set({ areaUnit }),
}))
