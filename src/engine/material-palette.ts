import { Color } from 'three'
import type { HitlOverridePatch, LightingRig } from '../types/contracts'

export const MATERIAL_SWATCHES = {
  floors: [
    { id: 'oak_engineered', label: 'Engineered Oak', color: '#b88a58' },
    { id: 'polished_concrete', label: 'Polished Concrete', color: '#aaa59b' },
    { id: 'vitrified_tile_beige', label: 'Beige Vitrified', color: '#d8c9ac' },
  ],
  walls: [
    { id: 'matte_white_paint', label: 'Matte White', color: '#f1ede4' },
    { id: 'warm_grey_plaster', label: 'Warm Grey Plaster', color: '#c9c1b2' },
    { id: 'polished_concrete', label: 'Board-formed Concrete', color: '#9a968d' },
  ],
} as const

export const LIGHTING_MOODS: readonly { id: string; label: string; rig: LightingRig }[] = [
  { id: 'golden_hour', label: 'Golden Hour', rig: { hdri_preset: 'golden_hour', sun_elevation_deg: 32, sun_azimuth_deg: 235, room_light_kelvin: 3200, exposure: 1.1 } },
  { id: 'clear_noon', label: 'Clear Noon', rig: { hdri_preset: 'clear_noon', sun_elevation_deg: 78, sun_azimuth_deg: 180, room_light_kelvin: 5600, exposure: 1 } },
  { id: 'overcast_day', label: 'Soft Overcast', rig: { hdri_preset: 'overcast_day', sun_elevation_deg: 40, sun_azimuth_deg: 200, room_light_kelvin: 6500, exposure: 0.9 } },
  { id: 'studio_soft', label: 'Studio', rig: { hdri_preset: 'studio_soft', sun_elevation_deg: 45, sun_azimuth_deg: 215, room_light_kelvin: 3500, exposure: 1 } },
]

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
