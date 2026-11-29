import type { AmbientMood, LightingRig, LightingSpec } from '../types/contracts'

type Vec3 = [number, number, number]
type RigInputs = LightingSpec['rig']

interface SkyPreset {
  background: string
  hemisphereSky: string
  hemisphereGround: string
  hemisphereIntensity: number
  environmentIntensity: number
  sunMultiplier: number
}

/** Mirrors `strataiq_studio/geometry/lighting.py`; `scripts/lighting-vectors.json` keeps the two in step. */
const SKY_PRESETS: Record<string, SkyPreset> = {
  studio_soft: { background: '#eef1f6', hemisphereSky: '#dfe6f2', hemisphereGround: '#d8d2c6', hemisphereIntensity: 0.6, environmentIntensity: 0.65, sunMultiplier: 0.7 },
  overcast_day: { background: '#dfe4ea', hemisphereSky: '#cfd8e3', hemisphereGround: '#bdb8ae', hemisphereIntensity: 0.85, environmentIntensity: 0.8, sunMultiplier: 0.25 },
  golden_hour: { background: '#f4dcb8', hemisphereSky: '#f6d9b0', hemisphereGround: '#b9a58c', hemisphereIntensity: 0.5, environmentIntensity: 0.55, sunMultiplier: 1.0 },
  clear_noon: { background: '#dbe9fb', hemisphereSky: '#cfe3ff', hemisphereGround: '#cfc7b8', hemisphereIntensity: 0.55, environmentIntensity: 0.7, sunMultiplier: 1.15 },
}

const MOOD_TINTS: Record<AmbientMood, readonly [string, number]> = {
  NEUTRAL: ['#ffffff', 0],
  WARM: ['#ffd9a8', 0.18],
  COOL: ['#bcd7ff', 0.18],
  GOLDEN_HOUR: ['#ffc27a', 0.25],
}

const SUN_BASE_INTENSITY = 3.2
const SUN_COOLEST_K = 6500
const SUN_WARMEST_K = 2200
const SUN_WARM_UNTIL_DEG = 60
const CHANNEL_STEPS = 255

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits

export function hexToRgb(hex: string): Vec3 {
  return [parseInt(hex.slice(1, 3), 16) / CHANNEL_STEPS, parseInt(hex.slice(3, 5), 16) / CHANNEL_STEPS, parseInt(hex.slice(5, 7), 16) / CHANNEL_STEPS]
}

export function rgbToHex([r, g, b]: Vec3): string {
  const channel = (value: number) => Math.round(clamp(value, 0, 1) * CHANNEL_STEPS).toString(16).padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

function mixHex(base: string, target: string, amount: number): string {
  const a = hexToRgb(base)
  const b = hexToRgb(target)
  return rgbToHex([a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount])
}

export function kelvinToHex(kelvin: number): string {
  const temp = kelvin / 100
  const red = temp <= 66 ? 255 : 329.698727446 * (temp - 60) ** -0.1332047592
  const green = temp <= 66 ? 99.4708025861 * Math.log(temp) - 161.1195681661 : 288.1221695283 * (temp - 60) ** -0.0755148492
  const blue = temp >= 66 ? 255 : temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307
  return rgbToHex([clamp(red, 0, 255) / CHANNEL_STEPS, clamp(green, 0, 255) / CHANNEL_STEPS, clamp(blue, 0, 255) / CHANNEL_STEPS])
}

export function sunDirection(elevationDeg: number, azimuthDeg: number): Vec3 {
  const elevation = (elevationDeg * Math.PI) / 180
  const azimuth = (azimuthDeg * Math.PI) / 180
  return [round(Math.cos(elevation) * Math.sin(azimuth), 6), round(Math.sin(elevation), 6), round(-Math.cos(elevation) * Math.cos(azimuth), 6)]
}

function sunKelvin(elevationDeg: number): number {
  const warmth = (clamp(elevationDeg, 0, SUN_WARM_UNTIL_DEG) / SUN_WARM_UNTIL_DEG) ** 0.6
  return SUN_WARMEST_K + (SUN_COOLEST_K - SUN_WARMEST_K) * warmth
}

export function presetFor(name: string): SkyPreset {
  const preset = SKY_PRESETS[name]
  if (!preset) throw new Error(`Unknown HDRI preset "${name}" in the lighting rig`)
  return preset
}

export function resolveRig(rig: RigInputs, mood: AmbientMood): Pick<LightingSpec, 'sun' | 'sky' | 'exposure'> {
  const preset = presetFor(rig.hdri_preset)
  const [tint, amount] = MOOD_TINTS[mood]
  return {
    sun: {
      direction: sunDirection(rig.sun_elevation_deg, rig.sun_azimuth_deg),
      color: kelvinToHex(sunKelvin(rig.sun_elevation_deg)),
      intensity: round(SUN_BASE_INTENSITY * preset.sunMultiplier * (0.35 + 0.65 * Math.sin((rig.sun_elevation_deg * Math.PI) / 180)), 4),
    },
    sky: {
      background: mixHex(preset.background, tint, amount),
      hemisphere_sky: mixHex(preset.hemisphereSky, tint, amount),
      hemisphere_ground: preset.hemisphereGround,
      hemisphere_intensity: preset.hemisphereIntensity,
      environment_intensity: preset.environmentIntensity,
    },
    exposure: rig.exposure,
  }
}

/** Re-derives everything that follows the rig (HITL sliders) while keeping the studio's room layout and shadow bounds. */
export function applyRig(spec: LightingSpec, rig: LightingRig): LightingSpec {
  const inputs: RigInputs = {
    hdri_preset: rig.hdri_preset,
    sun_elevation_deg: rig.sun_elevation_deg,
    sun_azimuth_deg: rig.sun_azimuth_deg,
    room_light_kelvin: rig.room_light_kelvin,
    exposure: rig.exposure,
  }
  const roomColor = kelvinToHex(rig.room_light_kelvin)
  return {
    ...spec,
    rig: inputs,
    ...resolveRig(inputs, spec.mood),
    interior_lights: spec.interior_lights.map((light) => ({ ...light, color: roomColor })),
  }
}
