import { Color } from 'three'
import { DEMO_LISTINGS, MATERIAL_SWATCHES } from '../data/demo-residence'
import type { HitlOverridePatch } from '../types/contracts'

export const BUILDING = {
  width: 24,
  depth: 12,
  floorHeight: 3.4,
  slab: 0.35,
  floors: 3,
  unitsPerFloor: 4,
} as const

export const WORLD_BOUNDS = { x: 34, z: 34 } as const
export const EYE_HEIGHT_M = 1.6

export const FLOOR_COLORS: Record<string, string> = Object.fromEntries(
  MATERIAL_SWATCHES.floors.map((swatch) => [swatch.id, swatch.color]),
)
export const WALL_COLORS: Record<string, string> = Object.fromEntries(
  MATERIAL_SWATCHES.walls.map((swatch) => [swatch.id, swatch.color]),
)

export const STAGING_DIMENSIONS: Record<string, readonly [number, number, number]> = {
  sofa_3_seater: [2.1, 0.8, 0.95],
  coffee_table: [1.1, 0.4, 0.6],
  bed_queen: [1.6, 0.55, 2.1],
  wardrobe_2_door: [1.2, 2.0, 0.6],
  dining_table_4: [1.4, 0.75, 0.9],
  tv_unit: [1.6, 0.5, 0.4],
}

export const UNIT_SLOTS = DEMO_LISTINGS.map((listing, index) => ({
  listing,
  slot: index % BUILDING.unitsPerFloor,
}))

const UNIT_WIDTH = BUILDING.width / BUILDING.unitsPerFloor

export function unitCenter(floor: number, slot: number): [number, number, number] {
  const x = -BUILDING.width / 2 + UNIT_WIDTH * (slot + 0.5)
  const y = floor * BUILDING.floorHeight + BUILDING.slab + (BUILDING.floorHeight - BUILDING.slab) / 2
  return [x, y, 0]
}

export function unitSize(): [number, number, number] {
  return [UNIT_WIDTH - 0.3, BUILDING.floorHeight - BUILDING.slab - 0.2, BUILDING.depth - 0.6]
}

export function floorSurfaceY(floor: number): number {
  return floor * BUILDING.floorHeight + BUILDING.slab / 2
}

export function materialColorFor(
  patch: HitlOverridePatch,
  semanticPath: string,
  fallback: string,
  lookup: Record<string, string>,
): string {
  const binding = patch.material_bindings.find((item) => item.anchor.semantic_path === semanticPath)
  return (binding && lookup[binding.preset_id]) ?? fallback
}

export function kelvinToColor(kelvin: number): Color {
  const temp = kelvin / 100
  const red = temp <= 66 ? 255 : 329.698727446 * (temp - 60) ** -0.1332047592
  const green = temp <= 66 ? 99.4708025861 * Math.log(temp) - 161.1195681661 : 288.1221695283 * (temp - 60) ** -0.0755148492
  const blue = temp >= 66 ? 255 : temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307
  const clamp = (value: number) => Math.min(255, Math.max(0, value)) / 255
  return new Color(clamp(red), clamp(green), clamp(blue))
}

export function sunPosition(elevationDeg: number, azimuthDeg: number, distance: number): [number, number, number] {
  const elevation = (elevationDeg * Math.PI) / 180
  const azimuth = (azimuthDeg * Math.PI) / 180
  return [
    distance * Math.cos(elevation) * Math.sin(azimuth),
    distance * Math.sin(elevation),
    -distance * Math.cos(elevation) * Math.cos(azimuth),
  ]
}

export function pushOutOfBuilding(x: number, z: number): [number, number] {
  const halfWidth = BUILDING.width / 2 + 0.6
  const halfDepth = BUILDING.depth / 2 + 0.6
  if (Math.abs(x) >= halfWidth || Math.abs(z) >= halfDepth) return [x, z]
  const toX = halfWidth - Math.abs(x)
  const toZ = halfDepth - Math.abs(z)
  return toX < toZ ? [Math.sign(x || 1) * halfWidth, z] : [x, Math.sign(z || 1) * halfDepth]
}
