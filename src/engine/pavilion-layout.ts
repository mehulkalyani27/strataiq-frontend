import { Color } from 'three'
import { MATERIAL_SWATCHES } from '../data/demo-residence'
import type { HitlOverridePatch } from '../types/contracts'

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
