import type { BuildingManifest, TemplateManifest, Unit } from '../types/contracts'
import type { ResidenceListing } from '../types/showcase'

/** One listing per manifest unit, joined to its inventory record by unit code; geometry stays per template. */
export function buildListings(
  building: BuildingManifest,
  templates: Record<string, TemplateManifest>,
  units: readonly Unit[],
): ResidenceListing[] {
  const inventory = new Map(units.map((unit) => [unit.external_ref, unit]))
  return building.slots.flatMap((slot) => {
    const template = slot.template_id ? templates[slot.template_id] : undefined
    if (!template || slot.status !== 'READY') return []
    return slot.units.flatMap((entry) => {
      const shell = template.levels.flatMap((level) => level.unit_shells).find((candidate) => candidate.local_id === entry.local_unit_id)
      if (!shell) return []
      return [{ code: entry.unit_code, floor: slot.floor_number, area_sqm: shell.area_sqm, unit: inventory.get(entry.unit_code) ?? null }]
    })
  })
}
