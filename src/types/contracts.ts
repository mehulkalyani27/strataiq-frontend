import { z } from 'zod'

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
export const AGENT_PROVIDERS = ['DISABLED', 'GEMINI_CLI', 'API_GEMINI', 'API_LITELLM', 'LOCAL_VLLM'] as const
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

export const pickShellSchema = z.object({
  id: z.string(),
  unit_id: z.string().nullish(),
  mesh_name: z.string(),
})

export const bundleAssetsSchema = z.object({
  lod0_glb: z.string(),
  lod1_glb: z.string(),
  lightmap_ktx2: z.string(),
  lightmap_png: z.string(),
})

export const bundleManifestSchema = z.object({
  version: z.string(),
  coordinate_system: z.literal('Y_UP_METERS'),
  spawn: z.object({ position: vec3Schema, yaw_degrees: z.number() }),
  bounds: z.object({ min: vec3Schema, max: vec3Schema }),
  rooms: z.array(roomSchema),
  wall_colliders: z.array(wallColliderSchema),
  pick_shells: z.array(pickShellSchema),
  assets: bundleAssetsSchema,
})

const vec3TupleSchema = z.tuple([z.number(), z.number(), z.number()])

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
  manifest: bundleManifestSchema.nullable(),
})

export type PipelineStage = z.infer<typeof pipelineStageSchema>
export type ProjectLifecycle = z.infer<typeof projectLifecycleSchema>
export type UnitStatus = z.infer<typeof unitStatusSchema>
export type InventoryAuthorityMode = z.infer<typeof inventoryAuthorityModeSchema>
export type RetentionMode = z.infer<typeof retentionModeSchema>
export type Vec3 = z.infer<typeof vec3Schema>
export type Room = z.infer<typeof roomSchema>
export type WallCollider = z.infer<typeof wallColliderSchema>
export type PickShell = z.infer<typeof pickShellSchema>
export type BundleAssets = z.infer<typeof bundleAssetsSchema>
export type BundleManifest = z.infer<typeof bundleManifestSchema>
export type Unit = z.infer<typeof unitSchema>
export type PipelineJob = z.infer<typeof pipelineJobSchema>
export type Project = z.infer<typeof projectSchema>
export type AgentProvider = z.infer<typeof agentProviderSchema>
export type MultiAnchorKey = z.infer<typeof multiAnchorKeySchema>
export type MaterialBinding = z.infer<typeof materialBindingSchema>
export type LightingRig = z.infer<typeof lightingRigSchema>
export type StagingAsset = z.infer<typeof stagingAssetSchema>
export type CameraWaypoint = z.infer<typeof cameraWaypointSchema>
export type PersonaAuditSummary = z.infer<typeof personaAuditSummarySchema>
export type AiDesignAudit = z.infer<typeof aiDesignAuditSchema>
export type HitlOverridePatch = z.infer<typeof hitlOverridePatchSchema>
