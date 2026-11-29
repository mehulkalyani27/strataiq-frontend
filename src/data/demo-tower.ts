import type { TemplateManifest } from '../types/contracts'
import type { SlotSpec, TemplateSpec, TowerSpec } from '../engine/tower-layout'

type Point = [number, number]
export type DemoTemplateKind = 'typical' | 'penthouse'

const UNIT_W = 6
const DEPTH = 12
const SPLIT = 7
const CORE = { x0: 12, x1: 15 }
const DOOR_W = 0.9
const DATUM: Point = [13.5, 6]
const EYE_M = 1.6

const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
]

/** A tower-scale stand-in for what the studio produces from a DXF: same shape as `template_manifest.json`. */
export function makeDemoTemplate(kind: DemoTemplateKind, templateId: string): TemplateManifest {
  const unitX = kind === 'typical' ? [0, 6, 15, 21] : [6, 15]
  const outline: Point = kind === 'typical' ? [0, 27] : [6, 21]
  const local = ([x, z]: Point): Point => [x - DATUM[0], z - DATUM[1]]

  const doorCuts = unitX.map((x) => [x + UNIT_W / 2 - DOOR_W / 2, x + UNIT_W / 2 + DOOR_W / 2] as Point)
  const southPieces: [Point, Point][] = []
  let cursor = outline[0]
  for (const [from, to] of doorCuts) {
    if (from > cursor) southPieces.push([[cursor, 0], [from, 0]])
    cursor = to
  }
  if (outline[1] > cursor) southPieces.push([[cursor, 0], [outline[1], 0]])

  const segments: [Point, Point][] = [
    ...southPieces,
    [[outline[1], 0], [outline[1], DEPTH]],
    [[outline[1], DEPTH], [outline[0], DEPTH]],
    [[outline[0], DEPTH], [outline[0], 0]],
  ]
  const partitions = [...new Set([...unitX, ...unitX.map((x) => x + UNIT_W), CORE.x0, CORE.x1])].filter(
    (x) => x > outline[0] && x < outline[1],
  )
  for (const x of partitions) segments.push([[x, 0], [x, DEPTH]])
  for (const x of unitX) segments.push([[x, SPLIT], [x + UNIT_W, SPLIT]])

  const walls = segments.map(([a, b]) => ({ start: local(a), end: local(b), thickness: 0.2, height: 2.7 }))
  const rooms = unitX.flatMap((x, index) => [
    { id: `room_${index * 2 + 1}`, name: 'Living', polygon: rect(x + 0.1, 0.1, x + UNIT_W - 0.1, SPLIT - 0.1).map(local) },
    { id: `room_${index * 2 + 2}`, name: 'Bedroom', polygon: rect(x + 0.1, SPLIT + 0.1, x + UNIT_W - 0.1, DEPTH - 0.1).map(local) },
  ])
  rooms.push({ id: 'room_core', name: 'Lift & Stair Core', polygon: rect(CORE.x0 + 0.1, 0.1, CORE.x1 - 0.1, DEPTH - 0.1).map(local) })
  const unitShells = unitX.map((x, index) => ({
    local_id: `U${String(index + 1).padStart(2, '0')}`,
    name: `${kind === 'penthouse' ? 'Penthouse' : 'Flat'} ${index + 1}`,
    polygon: rect(x, 0, x + UNIT_W, DEPTH).map(local),
    centroid: local([x + UNIT_W / 2, DEPTH / 2]),
    area_sqm: UNIT_W * DEPTH,
    synthetic: false,
    room_ids: [`room_${index * 2 + 1}`, `room_${index * 2 + 2}`],
  }))
  const openings = unitX.flatMap((x, index) => [
    { id: `door_${index + 1}`, kind: 'DOOR' as const, position: local([x + UNIT_W / 2, 0]), width: DOOR_W },
    { id: `window_${index + 1}`, kind: 'WINDOW' as const, position: local([x + UNIT_W / 2, DEPTH]), width: 1.2 },
  ])
  const tour = rooms
    .filter((room) => room.id !== 'room_core')
    .slice(0, 6)
    .map((room, index, all) => {
      const polygon = room.polygon
      const cx = polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length
      const cz = polygon.reduce((sum, p) => sum + p[1], 0) / polygon.length
      const next = all[index + 1]
      const target: Point = next
        ? [next.polygon.reduce((s, p) => s + p[0], 0) / next.polygon.length, next.polygon.reduce((s, p) => s + p[1], 0) / next.polygon.length]
        : [cx + 1, cz]
      return {
        id: `stop_${index + 1}`,
        label: room.name,
        position_xyz: [cx, EYE_M, cz] as [number, number, number],
        look_at_xyz: [target[0], EYE_M, target[1]] as [number, number, number],
      }
    })
  const spawn = local([unitX[0]! + UNIT_W / 2, 1.2])
  const minX = local([outline[0], 0])[0]
  const maxX = local([outline[1], 0])[0]

  return {
    version: '1',
    template_id: templateId,
    datum_source: 'CORE',
    source_origin_xy: DATUM,
    bbox_center_xy: [(minX + maxX) / 2, 0],
    core_centroid_xy: [0, 0],
    spawn: { position: { x: spawn[0], y: 0, z: spawn[1] }, yaw_degrees: 180 },
    bounds: { min: { x: minX, y: 0, z: -DATUM[1] }, max: { x: maxX, y: 2.7, z: DEPTH - DATUM[1] } },
    rooms,
    walls,
    wall_colliders: walls.map((w) => ({ start: w.start, end: w.end })),
    openings,
    unit_shells: unitShells,
    tour,
    scale: { factor_to_m: 1, method: 'HEADER', confidence: 0.95, needs_confirmation: false },
    alignment: { offset_xy: [0, 0], method: 'CORE_CENTROID', confidence: 0.9 },
    playable_fallbacks: ['AUTO_TOUR'],
    design_vibe: null,
    bake: { status: 'PENDING', input_sha256: '0'.repeat(64), ceiling_height_m: 2.7 },
    assets: { lod0_glb: null, lod1_glb: null, lightmap_ktx2: null, lightmap_png: null },
  }
}

export const DEMO_TOWER_ID = 'demo-tower'
export const DEMO_TOWER: TowerSpec = {
  id: DEMO_TOWER_ID,
  name: 'Aurelia Residences',
  total_floors: 12,
  default_floor_height_m: 3,
  unit_prefix: 'A',
}

export const DEMO_TEMPLATE_IDS = { typical: 'tpl-typical', penthouse: 'tpl-penthouse' } as const

export function initialDemoState(): { slots: SlotSpec[]; specs: TemplateSpec[]; templates: Record<string, TemplateManifest> } {
  const typical = makeDemoTemplate('typical', DEMO_TEMPLATE_IDS.typical)
  const penthouse = makeDemoTemplate('penthouse', DEMO_TEMPLATE_IDS.penthouse)
  const toSpec = (m: TemplateManifest, label: string): TemplateSpec => ({
    id: m.template_id, label, status: 'READY', bake_status: 'PENDING', manifest_path: null,
    unit_shells: m.unit_shells.map((u) => ({ local_id: u.local_id })),
  }) // prettier-ignore
  const slots: SlotSpec[] = Array.from({ length: DEMO_TOWER.total_floors }, (_, index) => {
    const floor = index + 1
    return {
      floor_number: floor,
      label: floor === 1 ? 'Ground' : floor === DEMO_TOWER.total_floors ? 'Penthouse' : `Floor ${floor}`,
      template_id: floor === 1 ? null : floor === DEMO_TOWER.total_floors ? penthouse.template_id : typical.template_id,
      floor_height_m: floor === 1 ? 4.5 : floor === DEMO_TOWER.total_floors ? 3.8 : null,
      unit_prefix: null,
      unit_code_overrides: {},
      alignment_offset_xy: [0, 0],
      alignment_source: 'AUTO',
    }
  })
  return {
    slots,
    specs: [toSpec(typical, 'Typical floor'), toSpec(penthouse, 'Penthouse')],
    templates: { [typical.template_id]: typical, [penthouse.template_id]: penthouse },
  }
}
