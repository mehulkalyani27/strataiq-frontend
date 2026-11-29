import type { HitlOverridePatch, LightingRig } from '../types/contracts'
import type { BrokerProfile, ProjectCard, ResidenceListing } from '../types/showcase'

export const DEMO_SLUG = 'aurelia-residences'
export const DEMO_PROJECT_ID = 'demo-project'
export const FLOOR_COUNT = 3
export const UNITS_PER_FLOOR = 4

const FLOOR_PRICE_STEP_AED = 180_000
const BASE_PRICE_AED = 2_450_000
const BEDROOMS_BY_SLOT = [1, 2, 2, 3] as const
const AREA_BY_BEDROOMS: Record<number, number> = { 1: 78, 2: 118, 3: 164 }
const VIEWS = ['Marina', 'Skyline', 'Garden', 'Sea'] as const
const STATUS_BY_INDEX = ['AVAILABLE', 'AVAILABLE', 'RESERVED', 'AVAILABLE', 'SOLD', 'AVAILABLE'] as const

export const DEMO_LISTINGS: ResidenceListing[] = Array.from(
  { length: FLOOR_COUNT * UNITS_PER_FLOOR },
  (_, index) => {
    const floor = Math.floor(index / UNITS_PER_FLOOR)
    const slot = index % UNITS_PER_FLOOR
    const bedrooms = BEDROOMS_BY_SLOT[slot] ?? 1
    const area = (AREA_BY_BEDROOMS[bedrooms] ?? 78) + floor * 4
    const code = `A-${floor + 1}0${slot + 1}`
    return {
      id: `unit-${code.toLowerCase()}`,
      project_id: DEMO_PROJECT_ID,
      external_ref: code,
      status: STATUS_BY_INDEX[index % STATUS_BY_INDEX.length] ?? 'AVAILABLE',
      logical_version: 1,
      fencing_token: 1,
      pick_shell_id: `shell-${code.toLowerCase()}`,
      code,
      floor,
      bedrooms,
      area_sqm: area,
      price_aed: BASE_PRICE_AED + floor * FLOOR_PRICE_STEP_AED + bedrooms * 520_000,
      view: VIEWS[slot] ?? 'Skyline',
    }
  },
)

export const DEMO_PROJECTS: ProjectCard[] = [
  { slug: DEMO_SLUG, name: 'Aurelia Residences', tower: 'Tower A', lifecycle: 'STAGING', unitCount: 12, accent: '#9c7a3a' },
  { slug: 'oasis-courtyard', name: 'Oasis Courtyard', tower: 'Block C', lifecycle: 'PUBLISHED', unitCount: 48, accent: '#4d6a5c' },
  { slug: 'meridian-heights', name: 'Meridian Heights', tower: 'Tower B', lifecycle: 'DRAFT', unitCount: 96, accent: '#b0533a' },
]

export const DEMO_BROKERS: Record<string, BrokerProfile> = {
  'nadia-k': { id: 'nadia-k', agency: 'Gulf Crest Realty', advisor: 'Nadia Karim', whatsapp: '971500000001' },
  'omar-h': { id: 'omar-h', agency: 'Palm & Pearl Advisory', advisor: 'Omar Haddad', whatsapp: '971500000002' },
}

export const DEFAULT_ADVISOR_WHATSAPP = '971500000000'

export const DEMO_AI_LIGHTING: LightingRig = {
  hdri_preset: 'golden_hour',
  sun_elevation_deg: 32,
  sun_azimuth_deg: 235,
  room_light_kelvin: 3200,
  exposure: 1.1,
}

export const DEMO_AI_PATCH: HitlOverridePatch = {
  material_bindings: [
    { anchor: { global_id: null, semantic_path: 'facade', centroid: null }, surface_class: 'IfcWall', preset_id: 'warm_grey_plaster' },
    { anchor: { global_id: null, semantic_path: 'floors', centroid: null }, surface_class: 'IfcSlab', preset_id: 'oak_engineered' },
  ],
  lighting_rig: DEMO_AI_LIGHTING,
  staging_assets: [
    { room_id: 'living-a-101', asset_id: 'sofa_3_seater', position_xz: [-9, -1.5], rotation_deg: 0 },
    { room_id: 'living-a-102', asset_id: 'dining_table_4', position_xz: [-3, -1], rotation_deg: 0 },
    { room_id: 'living-a-103', asset_id: 'sofa_3_seater', position_xz: [3, -1.5], rotation_deg: 0 },
    { room_id: 'bed-a-104', asset_id: 'bed_queen', position_xz: [9, -1], rotation_deg: 90 },
  ],
  camera_waypoints: [
    { id: 'spawn', label: 'Spawn', position_xyz: [0, 1.6, 17], look_at_xyz: [0, 1.6, 0] },
    { id: 'lobby', label: 'Entrance Lobby', position_xyz: [-6, 1.6, 9], look_at_xyz: [-6, 1.8, 0] },
    { id: 'terrace', label: 'Level 2 Terrace', position_xyz: [6, 5.2, 9], look_at_xyz: [6, 5.4, 0] },
    { id: 'sky', label: 'Sky Level', position_xyz: [0, 8.6, 10], look_at_xyz: [0, 8.8, 0] },
  ],
  ai_design_audit: {
    provider: 'GEMINI_CLI',
    model_id: 'gemini-2.5-pro',
    generated_at_utc: '2026-11-29T09:12:00Z',
    guardrail_rejections_count: 2,
    human_approved: false,
    code_mode_enabled: true,
    lineage_id: 'lin_9c1e4a7b2d5f8a03',
    lineage_sha256: '2b52281c96b94f611bdedc75f2ac104adbc5322dd815a19b5d3251e52fac75c1',
    mlflow_run_id: '7408a3ed6bd54707b916bf1e1c8ad589',
    mlflow_experiment_id: '1',
    critic_score: 0.93,
    persona_summaries: [
      { persona_id: 'spatial_architect', sdk_calls_count: 2, guardrail_rejections_count: 0, duration_ms: 3120, score: 1, summary: 'Spawn + 4 tour stops set' },
      { persona_id: 'material_specifier', sdk_calls_count: 4, guardrail_rejections_count: 1, duration_ms: 4410, score: 1, summary: 'Floors, facade, ceilings bound; glass-on-wall rejected' },
      { persona_id: 'lighting_director', sdk_calls_count: 2, guardrail_rejections_count: 0, duration_ms: 2890, score: 1, summary: 'Golden-hour rig for baking' },
      { persona_id: 'staging_specialist', sdk_calls_count: 7, guardrail_rejections_count: 1, duration_ms: 9650, score: 0.7, summary: '4 assets placed; 1 door-clearance retry' },
      { persona_id: 'design_critic', sdk_calls_count: 0, guardrail_rejections_count: 0, duration_ms: 4, score: 0.93, summary: 'Approved at 0.93' },
    ],
  },
}

export const MATERIAL_SWATCHES = {
  floors: [
    { id: 'oak_engineered', label: 'Engineered Oak', color: '#b88a58', surface: 'IfcSlab' },
    { id: 'polished_concrete', label: 'Polished Concrete', color: '#aaa59b', surface: 'IfcSlab' },
    { id: 'vitrified_tile_beige', label: 'Beige Vitrified', color: '#d8c9ac', surface: 'IfcSlab' },
  ],
  walls: [
    { id: 'matte_white_paint', label: 'Matte White', color: '#f1ede4', surface: 'IfcWall' },
    { id: 'warm_grey_plaster', label: 'Warm Grey Plaster', color: '#c9c1b2', surface: 'IfcWall' },
    { id: 'polished_concrete', label: 'Board-formed Concrete', color: '#9a968d', surface: 'IfcWall' },
  ],
} as const

export const LIGHTING_MOODS: { id: string; label: string; rig: LightingRig }[] = [
  { id: 'golden_hour', label: 'Golden Hour', rig: DEMO_AI_LIGHTING },
  { id: 'clear_noon', label: 'Clear Noon', rig: { hdri_preset: 'clear_noon', sun_elevation_deg: 78, sun_azimuth_deg: 180, room_light_kelvin: 5600, exposure: 1 } },
  { id: 'overcast_day', label: 'Soft Overcast', rig: { hdri_preset: 'overcast_day', sun_elevation_deg: 40, sun_azimuth_deg: 200, room_light_kelvin: 6500, exposure: 0.9 } },
  { id: 'studio_soft', label: 'Studio', rig: { hdri_preset: 'studio_soft', sun_elevation_deg: 45, sun_azimuth_deg: 215, room_light_kelvin: 3500, exposure: 1 } },
]
