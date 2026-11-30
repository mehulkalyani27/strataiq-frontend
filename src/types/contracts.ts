import { z } from 'zod'

const vec3TupleSchema = z.tuple([z.number(), z.number(), z.number()])

export const PIPELINE_STAGES = [
  'QUEUED',
  'PARSING',
  'RECONSTRUCTING',
  'BAKING',
  'COMPRESSING',
  'READY',
  'FAILED',
] as const
export const PROJECT_LIFECYCLES = ['DRAFT', 'STAGING', 'PUBLISHED', 'ARCHIVED'] as const
export const UNIT_STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD', 'UNAVAILABLE', 'SUPERSEDED'] as const
export const INVENTORY_AUTHORITY_MODES = ['EXTERNAL_AUTHORITATIVE', 'STRATAIQ_LEASE_MASTER'] as const
export const AGENT_PROVIDERS = ['DISABLED', 'CLAUDE_CLI', 'LOCAL_VLLM'] as const
export const RETENTION_MODES = ['RETENTION_ENABLED', 'EPHEMERAL_AUTO_PURGE'] as const

export const pipelineStageSchema = z.enum(PIPELINE_STAGES)
export const projectLifecycleSchema = z.enum(PROJECT_LIFECYCLES)
export const unitStatusSchema = z.enum(UNIT_STATUSES)
export const inventoryAuthorityModeSchema = z.enum(INVENTORY_AUTHORITY_MODES)
export const agentProviderSchema = z.enum(AGENT_PROVIDERS)
export const retentionModeSchema = z.enum(RETENTION_MODES)

export const vec3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() })
const point2Schema = z.tuple([z.number(), z.number()])

export const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  polygon: z.array(point2Schema),
})

export const wallColliderSchema = z.object({ start: point2Schema, end: point2Schema })

export const multiAnchorKeySchema = z.object({
  global_id: z.string().nullable(),
  semantic_path: z.string().nullable(),
  centroid: vec3TupleSchema.nullable(),
})

const provenanceShape = {
  persona_id: z.string().nullish(),
  lineage_step_id: z.string().nullish(),
}

export const materialBindingSchema = z.object({
  anchor: multiAnchorKeySchema,
  surface_class: z.string(),
  preset_id: z.string(),
  ...provenanceShape,
})

export const lightingRigSchema = z.object({
  hdri_preset: z.string(),
  sun_elevation_deg: z.number(),
  sun_azimuth_deg: z.number(),
  room_light_kelvin: z.number().int(),
  exposure: z.number(),
  ...provenanceShape,
})

export const stagingAssetSchema = z.object({
  room_id: z.string(),
  asset_id: z.string(),
  position_xz: point2Schema,
  rotation_deg: z.number(),
  ...provenanceShape,
})

export const cameraWaypointSchema = z.object({
  id: z.string(),
  label: z.string(),
  position_xyz: vec3TupleSchema,
  look_at_xyz: vec3TupleSchema,
  ...provenanceShape,
})

export const PERSONA_IDS = [
  'spatial_architect',
  'material_specifier',
  'lighting_director',
  'staging_specialist',
  'design_critic',
] as const

export const personaAuditSummarySchema = z.object({
  persona_id: z.string(),
  sdk_calls_count: z.number().int().nonnegative(),
  guardrail_rejections_count: z.number().int().nonnegative(),
  duration_ms: z.number().int().nonnegative(),
  score: z.number().min(0).max(1).nullish(),
  summary: z.string(),
})

export const aiDesignAuditSchema = z.object({
  provider: agentProviderSchema,
  model_id: z.string(),
  generated_at_utc: z.string(),
  guardrail_rejections_count: z.number().int().nonnegative(),
  human_approved: z.boolean(),
  code_mode_enabled: z.boolean().default(true),
  lineage_id: z.string().nullish(),
  lineage_sha256: z.string().nullish(),
  mlflow_run_id: z.string().nullish(),
  mlflow_experiment_id: z.string().nullish(),
  critic_score: z.number().min(0).max(1).nullish(),
  persona_summaries: z.array(personaAuditSummarySchema).default([]),
})

export const hitlOverridePatchSchema = z.object({
  material_bindings: z.array(materialBindingSchema),
  lighting_rig: lightingRigSchema.nullable(),
  staging_assets: z.array(stagingAssetSchema),
  camera_waypoints: z.array(cameraWaypointSchema),
  ai_design_audit: aiDesignAuditSchema.nullable(),
})

export const unitSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  external_ref: z.string(),
  status: unitStatusSchema,
  logical_version: z.number().int(),
  fencing_token: z.number().int(),
  pick_shell_id: z.string().nullable(),
})

export const pipelineJobSchema = z.object({
  id: z.string(),
  project_id: z.string(),
  stage: pipelineStageSchema,
  error: z.string().nullable(),
})

export const projectSchema = z.object({
  id: z.string(),
  slug: z.string(),
  lifecycle: projectLifecycleSchema,
})

export type PipelineStage = z.infer<typeof pipelineStageSchema>
export type ProjectLifecycle = z.infer<typeof projectLifecycleSchema>
export type UnitStatus = z.infer<typeof unitStatusSchema>
export type InventoryAuthorityMode = z.infer<typeof inventoryAuthorityModeSchema>
export type RetentionMode = z.infer<typeof retentionModeSchema>
export type Vec3 = z.infer<typeof vec3Schema>
export type Room = z.infer<typeof roomSchema>
export type WallCollider = z.infer<typeof wallColliderSchema>
export type Unit = z.infer<typeof unitSchema>
export type PipelineJob = z.infer<typeof pipelineJobSchema>
export type Project = z.infer<typeof projectSchema>
export type AgentProvider = z.infer<typeof agentProviderSchema>
export type MultiAnchorKey = z.infer<typeof multiAnchorKeySchema>
export type MaterialBinding = z.infer<typeof materialBindingSchema>
export type LightingRig = z.infer<typeof lightingRigSchema>
export type LightingSpec = z.infer<typeof lightingSpecSchema>
export type AmbientMood = z.infer<typeof ambientMoodSchema>
export type StagingAsset = z.infer<typeof stagingAssetSchema>
export type CameraWaypoint = z.infer<typeof cameraWaypointSchema>
export type PersonaAuditSummary = z.infer<typeof personaAuditSummarySchema>
export type AiDesignAudit = z.infer<typeof aiDesignAuditSchema>
export type HitlOverridePatch = z.infer<typeof hitlOverridePatchSchema>

export const SOURCE_FORMATS = ['IFC', 'DWG', 'DXF'] as const
export const sourceFormatSchema = z.enum(SOURCE_FORMATS)

export const scaleInfoSchema = z.object({
  factor_to_m: z.number().positive(),
  method: z.enum(['HEADER', 'INFERRED', 'ASSUMED']),
  confidence: z.number().min(0).max(1),
  needs_confirmation: z.boolean(),
})

export const templateWallSchema = z.object({
  start: point2Schema,
  end: point2Schema,
  thickness: z.number(),
  height: z.number(),
})

export const openingSchema = z.object({
  id: z.string(),
  kind: z.enum(['DOOR', 'WINDOW']),
  position: point2Schema,
  width: z.number(),
})

export const unitShellSchema = z.object({
  local_id: z.string(),
  name: z.string(),
  polygon: z.array(point2Schema),
  centroid: point2Schema,
  area_sqm: z.number(),
  room_ids: z.array(z.string()),
})

export const tourStopSchema = z.object({
  id: z.string(),
  label: z.string(),
  position_xyz: vec3TupleSchema,
  look_at_xyz: vec3TupleSchema,
})

const hexColorSchema = z.string().regex(/^#[0-9a-f]{6}$/)

export const ambientMoodSchema = z.enum(['NEUTRAL', 'WARM', 'COOL', 'GOLDEN_HOUR'])

export const lightingSpecSchema = z.object({
  version: z.literal('1'),
  rig: z.object({
    hdri_preset: z.string(),
    sun_elevation_deg: z.number(),
    sun_azimuth_deg: z.number(),
    room_light_kelvin: z.number(),
    exposure: z.number(),
  }),
  mood: ambientMoodSchema,
  sun: z.object({ direction: vec3TupleSchema, color: hexColorSchema, intensity: z.number() }),
  sky: z.object({
    background: hexColorSchema,
    hemisphere_sky: hexColorSchema,
    hemisphere_ground: hexColorSchema,
    hemisphere_intensity: z.number(),
    environment_intensity: z.number(),
  }),
  exposure: z.number(),
  interior_lights: z.array(z.object({ position: vec3TupleSchema, color: hexColorSchema, intensity: z.number(), distance: z.number() })),
  shadow: z.object({ center: vec3TupleSchema, radius: z.number(), map_size: z.number().int(), bias: z.number(), normal_bias: z.number() }),
  ao: z.object({ enabled: z.boolean(), radius: z.number(), intensity: z.number() }),
})

export const templateLevelSchema = z.object({
  storey_id: z.string(),
  name: z.string(),
  floor_number: z.number().int().positive(),
  elevation_m: z.number(),
  height_m: z.number().positive(),
  glb_node: z.string(),
  spawn: z.object({ position: vec3Schema, yaw_degrees: z.number() }),
  bounds: z.object({ min: vec3Schema, max: vec3Schema }),
  rooms: z.array(roomSchema),
  walls: z.array(templateWallSchema),
  wall_colliders: z.array(wallColliderSchema),
  openings: z.array(openingSchema),
  unit_shells: z.array(unitShellSchema),
  tour: z.array(tourStopSchema),
})

export const templateManifestSchema = z.object({
  version: z.literal('2'),
  template_id: z.string(),
  source_format: sourceFormatSchema,
  schema_version: z.string(),
  building_name: z.string(),
  datum_source: z.string(),
  source_origin_xy: point2Schema,
  datum_elevation_m: z.number(),
  core_centroid_xy: point2Schema.nullable(),
  scale: scaleInfoSchema,
  levels: z.array(templateLevelSchema).min(1),
  bake: z.object({ status: z.string(), input_sha256: z.string() }),
  lighting: lightingSpecSchema,
  assets: z.record(z.string(), z.string().nullable()),
})

export const slotStatusSchema = z.enum(['EMPTY', 'PROCESSING', 'READY', 'FAILED'])

export const manifestSlotSchema = z.object({
  floor_number: z.number().int().positive(),
  label: z.string(),
  status: slotStatusSchema,
  template_id: z.string().nullable(),
  z_elevation_m: z.number(),
  floor_height_m: z.number(),
  ceiling_height_m: z.number(),
  units: z.array(z.object({ unit_code: z.string(), local_unit_id: z.string(), pick_shell_id: z.string() })),
})

export const buildingManifestSchema = z.object({
  version: z.literal('2'),
  coordinate_system: z.literal('Y_UP_METERS'),
  generated_at_utc: z.string(),
  tower: z.object({
    id: z.string(),
    name: z.string(),
    total_floors: z.number().int().positive(),
    default_floor_height_m: z.number(),
    unit_prefix: z.string(),
  }),
  total_height_m: z.number(),
  templates: z.array(
    z.object({
      id: z.string(),
      version: z.string(),
      label: z.string(),
      status: z.string(),
      bake_status: z.string(),
      error: z.string().nullable().optional(),
      manifest_path: z.string().nullable(),
      floors: z.array(z.number().int()),
    }),
  ),
  slots: z.array(manifestSlotSchema),
})

export const showcaseAcceptedSchema = z.object({
  tower_id: z.string(),
  template_id: z.string(),
  status: z.literal('QUEUED'),
  source: z.object({ format: sourceFormatSchema, schema_version: z.string(), description: z.string() }),
})

export type SourceFormat = z.infer<typeof sourceFormatSchema>
export type TemplateManifest = z.infer<typeof templateManifestSchema>
export type BuildingManifest = z.infer<typeof buildingManifestSchema>
export type ManifestSlot = z.infer<typeof manifestSlotSchema>
export type UnitShell = z.infer<typeof unitShellSchema>
export type TemplateLevel = z.infer<typeof templateLevelSchema>
export type ShowcaseAccepted = z.infer<typeof showcaseAcceptedSchema>
