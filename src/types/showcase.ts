import type { Unit } from './contracts'

export interface ResidenceListing {
  code: string
  floor: number
  area_sqm: number
  unit: Unit | null
}

export type Locale = 'en' | 'ar'
export type AreaUnit = 'sqm' | 'sqft'
