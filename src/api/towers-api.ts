import { ENV } from '../config/env'
import {
  buildingManifestSchema,
  templateManifestSchema,
  towerCreatedSchema,
  uploadAcceptedSchema,
  type FloorScope,
  type TemplateManifest,
} from '../types/contracts'
import { ApiError } from './api-error'
import { requestForm, requestJson } from './http-client'

export interface CreateTowerInput {
  name: string
  total_floors: number
  default_floor_height_m: number
  unit_prefix: string
}

export interface FloorUploadInput {
  file: File
  scope: FloorScope
  floorStart: number
  floorEnd: number
  label: string
  designVibe: string
  overallLengthM: number | null
}

export interface FloorPatchInput {
  label?: string
  floor_height_m?: number
  reset_floor_height?: boolean
  alignment_offset_xy?: [number, number]
  reset_alignment?: boolean
}

export const towersApi = {
  create: (input: CreateTowerInput) =>
    requestJson('/towers', towerCreatedSchema, { method: 'POST', body: JSON.stringify(input) }),
  getBuilding: (towerId: string, signal?: AbortSignal) =>
    requestJson(`/towers/${encodeURIComponent(towerId)}`, buildingManifestSchema, { signal }),
  patchFloor: (towerId: string, floor: number, patch: FloorPatchInput) =>
    requestJson(`/towers/${encodeURIComponent(towerId)}/floors/${floor}`, buildingManifestSchema, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  rebake: (towerId: string, floor: number) =>
    requestJson(`/towers/${encodeURIComponent(towerId)}/floors/${floor}/rebake`, uploadAcceptedSchema, { method: 'POST' }),
  uploadFloor: (towerId: string, input: FloorUploadInput) => {
    const form = new FormData()
    form.set('scope', input.scope)
    form.set('floor_start', String(input.floorStart))
    if (input.scope === 'TYPICAL_FLOOR_RANGE') form.set('floor_end', String(input.floorEnd))
    if (input.label) form.set('label', input.label)
    if (input.designVibe) form.set('design_vibe', input.designVibe)
    if (input.overallLengthM) form.set('overall_length_m', String(input.overallLengthM))
    form.set('file', input.file)
    return requestForm(`/towers/${encodeURIComponent(towerId)}/floor-uploads`, form, uploadAcceptedSchema)
  },
  fetchTemplateManifest: async (manifestPath: string): Promise<TemplateManifest> => {
    const response = await fetch(`${ENV.CDN_BASE_URL}/${manifestPath}`)
    if (!response.ok) throw new ApiError(response.status, manifestPath, 'template manifest unavailable')
    return templateManifestSchema.parse(await response.json())
  },
}
