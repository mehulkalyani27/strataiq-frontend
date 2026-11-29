import type { AreaUnit, Currency, Locale } from '../types/showcase'

const AED_PER_USD = 3.6725
const SQFT_PER_SQM = 10.7639

const INTL_LOCALE: Record<Locale, string> = { en: 'en-AE', ar: 'ar-AE' }

export function formatPrice(priceAed: number, currency: Currency, locale: Locale): string {
  const amount = currency === 'AED' ? priceAed : priceAed / AED_PER_USD
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatArea(areaSqm: number, unit: AreaUnit, locale: Locale): string {
  const value = unit === 'sqm' ? areaSqm : areaSqm * SQFT_PER_SQM
  const formatted = new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 0 }).format(value)
  return `${formatted} ${unit === 'sqm' ? 'm²' : 'ft²'}`
}
