import type { Locale } from '../types/showcase'

const STRINGS = {
  residences: { en: 'Residences', ar: 'الوحدات' },
  available: { en: 'Available', ar: 'متاح' },
  reserved: { en: 'Reserved', ar: 'محجوز' },
  sold: { en: 'Sold', ar: 'مباع' },
  unavailable: { en: 'Unavailable', ar: 'غير متاح' },
  superseded: { en: 'Superseded', ar: 'مستبدل' },
  bedrooms: { en: 'Bedrooms', ar: 'غرف النوم' },
  area: { en: 'Area', ar: 'المساحة' },
  price: { en: 'Price', ar: 'السعر' },
  view: { en: 'View', ar: 'الإطلالة' },
  floor: { en: 'Floor', ar: 'الطابق' },
  requestHold: { en: 'Request Private Hold', ar: 'اطلب حجزًا خاصًا' },
  holdPlaced: { en: 'Hold requested', ar: 'تم طلب الحجز' },
  whatsapp: { en: 'WhatsApp Advisor', ar: 'تواصل عبر واتساب' },
  exteriorOrbit: { en: 'Exterior Orbit', ar: 'مشهد خارجي' },
  walk: { en: 'Walk', ar: 'تجوّل' },
  tour: { en: 'Guided Tour', ar: 'جولة موجهة' },
  plan: { en: 'Floorplate', ar: 'المخطط' },
  permit: { en: 'DLD / RERA Permit', ar: 'تصريح دائرة الأراضي / ريرا' },
  permitSlot: { en: 'Permit no. pending', ar: 'رقم التصريح قيد الإصدار' },
  presentedBy: { en: 'Presented by', ar: 'بتقديم' },
  selectUnit: { en: 'Select a residence', ar: 'اختر وحدة' },
  walkHint: { en: 'Click the ground to walk · WASD to move · drag to look', ar: 'انقر على الأرض للمشي · WASD للحركة · اسحب للنظر' },
  liveSync: { en: 'Live', ar: 'مباشر' },
} as const

export type StringKey = keyof typeof STRINGS

export function translate(key: StringKey, locale: Locale): string {
  return STRINGS[key][locale]
}
