import { useMemo } from 'react'
import { levelFor } from '../engine/template-geometry'
import { useTowerStore } from '../store/tower-store'
import type { ManifestSlot, TemplateLevel, TemplateManifest } from '../types/contracts'

export interface ActiveFloor {
  slot: ManifestSlot
  template: TemplateManifest
  level: TemplateLevel
  origin: [number, number, number]
}

/** The floor being viewed: its slot, the storey it shows and where that storey sits in the building. */
export function useActiveFloor(): ActiveFloor | null {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  return useMemo(() => {
    const slot = building?.slots.find((candidate) => candidate.floor_number === activeFloor)
    const template = slot?.template_id ? templates[slot.template_id] : undefined
    const level = template ? levelFor(template, slot?.floor_number ?? 0) : undefined
    if (!slot || !template || !level) return null
    return { slot, template, level, origin: [0, slot.z_elevation_m, 0] }
  }, [building, templates, activeFloor])
}
