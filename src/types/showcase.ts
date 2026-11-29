import type { ProjectLifecycle, Unit } from './contracts'

export interface ResidenceListing extends Unit {
  code: string
  floor: number
  bedrooms: number
  area_sqm: number
  price_aed: number
  view: string
}

export interface ProjectCard {
  slug: string
  name: string
  tower: string
  lifecycle: ProjectLifecycle
  unitCount: number
  accent: string
}

export interface BrokerProfile {
  id: string
  agency: string
  advisor: string
  whatsapp: string
}

export type Locale = 'en' | 'ar'
export type Currency = 'AED' | 'USD'
export type AreaUnit = 'sqm' | 'sqft'
