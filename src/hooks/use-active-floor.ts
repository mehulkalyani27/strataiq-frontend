import { useMemo } from 'react'
import { useTowerStore } from '../store/tower-store'
import type { ManifestSlot, TemplateManifest } from '../types/contracts'

export interface ActiveFloor {
  slot: ManifestSlot
  template: TemplateManifest
  origin: [number, number, number]
}

/** The slot being viewed plus its shared template, placed at its derived elevation and alignment offset. */
export function useActiveFloor(): ActiveFloor | null {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  return useMemo(() => {
    const slot = building?.slots.find((candidate) => candidate.floor_number === activeFloor)
    const template = slot?.template_id ? templates[slot.template_id] : undefined
    if (!slot || !template) return null
    return { slot, template, origin: [slot.alignment_offset_xy[0], slot.z_elevation_m, slot.alignment_offset_xy[1]] }
  }, [building, templates, activeFloor])
}
