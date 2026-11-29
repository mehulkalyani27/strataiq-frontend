import type { Locale } from '../types/showcase'

const STRINGS = {
  residences: { en: 'Residences', ar: 'الوحدات' },
  available: { en: 'Available', ar: 'متاح' },
  reserved: { en: 'Reserved', ar: 'محجوز' },
  sold: { en: 'Sold', ar: 'مباع' },
  unavailable: { en: 'Unavailable', ar: 'غير متاح' },
  superseded: { en: 'Superseded', ar: 'مستبدل' },
  area: { en: 'Area', ar: 'المساحة' },
  floor: { en: 'Floor', ar: 'الطابق' },
  exteriorOrbit: { en: 'Exterior Orbit', ar: 'مشهد خارجي' },
  walk: { en: 'Walk', ar: 'تجوّل' },
  tour: { en: 'Guided Tour', ar: 'جولة موجهة' },
  plan: { en: 'Floorplate', ar: 'المخطط' },
  walkHint: { en: 'Click the ground to walk · WASD to move · drag to look', ar: 'انقر على الأرض للمشي · WASD للحركة · اسحب للنظر' },
  liveSync: { en: 'Live', ar: 'مباشر' },
} as const

export type StringKey = keyof typeof STRINGS

export function translate(key: StringKey, locale: Locale): string {
  return STRINGS[key][locale]
}
