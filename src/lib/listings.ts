import type { BuildingManifest, TemplateManifest, UnitStatus } from '../types/contracts'
import type { ResidenceListing } from '../types/showcase'

const VIEWS = ['Marina', 'Skyline', 'Garden', 'Sea'] as const
const PRICE_PER_SQM_AED = 34_000
const PRICE_PER_FLOOR_AED = 14_000
const STATUS_CYCLE: readonly UnitStatus[] = ['AVAILABLE', 'AVAILABLE', 'RESERVED', 'AVAILABLE', 'SOLD', 'AVAILABLE']

function stableIndex(code: string): number {
  return [...code].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7)
}

/** One listing per slot unit; geometry is shared per template, so listings are pure data. Demo pricing/status only. */
export function buildListings(building: BuildingManifest, templates: Record<string, TemplateManifest>): ResidenceListing[] {
  return building.slots.flatMap((slot) => {
    const template = slot.template_id ? templates[slot.template_id] : undefined
    if (!template || slot.status !== 'READY') return []
    return slot.units.map((unit, index) => {
      const shell = template.unit_shells.find((candidate) => candidate.local_id === unit.local_unit_id)
      const area = shell?.area_sqm ?? 70
      return {
        id: unit.unit_code,
        project_id: building.tower.id,
        external_ref: unit.unit_code,
        status: STATUS_CYCLE[stableIndex(unit.unit_code) % STATUS_CYCLE.length] ?? 'AVAILABLE',
        logical_version: 1,
        fencing_token: 1,
        pick_shell_id: unit.pick_shell_id,
        code: unit.unit_code,
        floor: slot.floor_number,
        bedrooms: Math.max(1, (shell?.room_ids.length ?? 2) - 1),
        area_sqm: Math.round(area),
        price_aed: Math.round(area * PRICE_PER_SQM_AED + slot.floor_number * PRICE_PER_FLOOR_AED),
        view: VIEWS[index % VIEWS.length] ?? 'Skyline',
      }
    })
  })
}
