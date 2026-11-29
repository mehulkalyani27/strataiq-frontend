import type { HitlOverridePatch, LightingRig } from './contracts'

export type CameraMode = 'ORBIT' | 'WALK'

export type UnitDisplayState = 'DEFAULT' | 'HOVERED' | 'SELECTED' | 'DIMMED'

export const LIGHTING_RANGES = {
  sunElevationDeg: { min: 0, max: 90, step: 1 },
  exposure: { min: 0.1, max: 4, step: 0.05 },
} as const

export const DEFAULT_LIGHTING_RIG: LightingRig = {
  hdri_preset: 'studio_soft',
  sun_elevation_deg: 45,
  sun_azimuth_deg: 180,
  room_light_kelvin: 3500,
  exposure: 1,
}

export const EMPTY_HITL_PATCH: HitlOverridePatch = {
  material_bindings: [],
  lighting_rig: null,
  staging_assets: [],
  camera_waypoints: [],
  ai_design_audit: null,
}
