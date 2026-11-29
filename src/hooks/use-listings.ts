import { useMemo } from 'react'
import { buildListings } from '../lib/listings'
import { useTowerStore } from '../store/tower-store'

export function useListings() {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const units = useTowerStore((state) => state.units)
  return useMemo(() => (building ? buildListings(building, templates, units) : []), [building, templates, units])
}
