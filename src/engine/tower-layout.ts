export const SLAB_THICKNESS_M = 0.3
export const EYE_HEIGHT_M = 1.6

export interface TowerSpec {
  id: string
  name: string
  total_floors: number
  default_floor_height_m: number
  unit_prefix: string
}

export interface SlotSpec {
  floor_number: number
  label: string
  template_id: string | null
  floor_height_m: number | null
  unit_prefix: string | null
  unit_code_overrides: Record<string, string>
  alignment_offset_xy: [number, number]
  alignment_source: 'AUTO' | 'MANUAL'
}

export interface TemplateSpec {
  id: string
  label: string
  status: string
  bake_status: string
  manifest_path: string | null
  unit_shells: { local_id: string }[]
}

const round6 = (value: number): number => Math.round(value * 1e6) / 1e6

export function computeElevations(
  totalFloors: number,
  defaultHeightM: number,
  overrides: Record<number, number>,
): [number, number][] {
  let z = 0
  return Array.from({ length: totalFloors }, (_, index) => {
    const height = overrides[index + 1] ?? defaultHeightM
    const entry: [number, number] = [round6(z), height]
    z += height
    return entry
  })
}

export const ceilingHeight = (floorHeightM: number): number => round6(floorHeightM - SLAB_THICKNESS_M)

export const unitCode = (prefix: string, floorNumber: number, unitIndex: number): string =>
  `${prefix}-${floorNumber}${String(unitIndex).padStart(2, '0')}`

function slotStatus(template: TemplateSpec | undefined): string {
  if (!template) return 'EMPTY'
  if (template.status === 'READY') return 'READY'
  return template.status === 'FAILED' ? 'FAILED' : 'PROCESSING'
}

/** Mirrors the backend's `build_building_manifest`: elevations are derived, never stored. */
export function buildBuildingManifest(
  tower: TowerSpec,
  slots: SlotSpec[],
  templates: TemplateSpec[],
  generatedAtUtc: string,
) {
  const overrides: Record<number, number> = {}
  for (const slot of slots) if (slot.floor_height_m != null) overrides[slot.floor_number] = slot.floor_height_m
  const levels = computeElevations(tower.total_floors, tower.default_floor_height_m, overrides)
  const byFloor = new Map(slots.map((slot) => [slot.floor_number, slot]))
  const byId = new Map(templates.map((template) => [template.id, template]))

  const manifestSlots = levels.map(([z, height], index) => {
    const floor = index + 1
    const slot = byFloor.get(floor)
    const template = slot?.template_id ? byId.get(slot.template_id) : undefined
    const prefix = slot?.unit_prefix ?? tower.unit_prefix
    const units = (template?.unit_shells ?? []).map((shell, shellIndex) => ({
      unit_code: slot?.unit_code_overrides[shell.local_id] ?? unitCode(prefix, floor, shellIndex + 1),
      local_unit_id: shell.local_id,
      pick_shell_id: shell.local_id,
    }))
    return {
      floor_number: floor,
      label: slot?.label ?? `Floor ${floor}`,
      status: slotStatus(template),
      template_id: template?.id ?? null,
      z_elevation_m: z,
      floor_height_m: height,
      ceiling_height_m: ceilingHeight(height),
      alignment_offset_xy: slot?.alignment_offset_xy ?? ([0, 0] as [number, number]),
      alignment_source: slot?.alignment_source ?? 'AUTO',
      unit_prefix: prefix,
      units,
    }
  })

  const manifestTemplates = templates
    .map((template) => ({
      id: template.id,
      version: `tpl_${template.id}`,
      label: template.label,
      status: template.status,
      bake_status: template.bake_status,
      manifest_path: template.manifest_path,
      floors: slots.filter((slot) => slot.template_id === template.id).map((slot) => slot.floor_number),
    }))
    .filter((template) => template.floors.length > 0)
    .sort((a, b) => (a.floors[0] ?? 0) - (b.floors[0] ?? 0))

  const last = levels[levels.length - 1]
  return {
    version: '1',
    coordinate_system: 'Y_UP_METERS',
    generated_at_utc: generatedAtUtc,
    tower,
    total_height_m: last ? round6(last[0] + last[1]) : 0,
    templates: manifestTemplates,
    slots: manifestSlots,
  }
}
