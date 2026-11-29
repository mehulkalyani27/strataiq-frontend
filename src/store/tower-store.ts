import { create } from 'zustand'
import { towersApi, type CreateTowerInput, type FloorPatchInput, type FloorUploadInput } from '../api/towers-api'
import { DEMO_TOWER, initialDemoState, makeDemoTemplate } from '../data/demo-tower'
import { ENV } from '../config/env'
import { buildBuildingManifest, type SlotSpec, type TemplateSpec, type TowerSpec } from '../engine/tower-layout'
import type { BuildingManifest, PipelineStage, TemplateManifest } from '../types/contracts'
import { usePortalStore } from './portal-store'

const POLL_INTERVAL_MS = 2500
const DEMO_PROCESSING_MS = 1600
const TOWER_STORAGE_KEY = 'strataiq.towerId'

interface DemoModel {
  tower: TowerSpec
  slots: SlotSpec[]
  specs: TemplateSpec[]
}

interface TowerState {
  mode: 'demo' | 'live'
  building: BuildingManifest | null
  templates: Record<string, TemplateManifest>
  activeFloor: number
  busy: boolean
  error: string | null
  demo: DemoModel | null
}

interface TowerActions {
  ensureLoaded: (backendLive: boolean) => Promise<void>
  setActiveFloor: (floor: number) => void
  createTower: (input: CreateTowerInput) => Promise<void>
  uploadFloor: (input: Omit<FloorUploadInput, 'file'> & { file: File | null }) => Promise<void>
  patchFloor: (floor: number, patch: FloorPatchInput) => Promise<void>
  clearError: () => void
}

let pollTimer: ReturnType<typeof setTimeout> | undefined

function readStoredTowerId(): string | undefined {
  try {
    return localStorage.getItem(TOWER_STORAGE_KEY) ?? ENV.TOWER_ID
  } catch {
    return ENV.TOWER_ID
  }
}

function rebuildDemo(model: DemoModel): BuildingManifest {
  return buildBuildingManifest(model.tower, model.slots, model.specs, new Date().toISOString()) as BuildingManifest
}

function firstPlayableFloor(building: BuildingManifest): number {
  return building.slots.find((slot) => slot.status === 'READY')?.floor_number ?? 1
}

export const useTowerStore = create<TowerState & TowerActions>((set, get) => {
  const applyDemo = (model: DemoModel, extra: Partial<TowerState> = {}) =>
    set({ demo: model, building: rebuildDemo(model), ...extra })

  const loadTemplates = async (building: BuildingManifest) => {
    const known = get().templates
    const missing = building.templates.filter((t) => t.status === 'READY' && t.manifest_path && !known[t.id])
    const loaded = await Promise.all(
      missing.map(async (t) => [t.id, await towersApi.fetchTemplateManifest(t.manifest_path ?? '')] as const),
    )
    if (loaded.length) set({ templates: { ...known, ...Object.fromEntries(loaded) } })
  }

  const syncJobStage = (building: BuildingManifest) => {
    const portal = usePortalStore.getState()
    if (!portal.jobLabel) return
    const statuses = building.slots.map((slot) => slot.status)
    const stage: PipelineStage = statuses.includes('FAILED') ? 'FAILED' : statuses.includes('PROCESSING') ? 'RECONSTRUCTING' : 'READY'
    portal.setJob(stage, portal.jobLabel)
  }

  const refreshLive = async (towerId: string): Promise<void> => {
    clearTimeout(pollTimer)
    try {
      const building = await towersApi.getBuilding(towerId)
      await loadTemplates(building)
      const active = get().activeFloor
      const activeSlot = building.slots.find((slot) => slot.floor_number === active)
      set({ building, error: null, activeFloor: activeSlot?.status === 'READY' ? active : firstPlayableFloor(building) })
      syncJobStage(building)
      if (building.slots.some((slot) => slot.status === 'PROCESSING')) {
        pollTimer = setTimeout(() => void refreshLive(towerId), POLL_INTERVAL_MS)
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Could not reach the backend' })
    }
  }

  return {
    mode: 'demo',
    building: null,
    templates: {},
    activeFloor: 2,
    busy: false,
    error: null,
    demo: null,

    ensureLoaded: async (backendLive) => {
      if (get().building) return
      const towerId = backendLive ? readStoredTowerId() : undefined
      if (towerId) {
        set({ mode: 'live', busy: true })
        await refreshLive(towerId)
        set({ busy: false })
        if (get().building) return
      }
      const demo = initialDemoState()
      set({ mode: 'demo', templates: demo.templates, activeFloor: 5 })
      applyDemo({ tower: DEMO_TOWER, slots: demo.slots, specs: demo.specs })
    },

    setActiveFloor: (floor) => set({ activeFloor: floor }),
    clearError: () => set({ error: null }),

    createTower: async (input) => {
      if (get().mode === 'live') {
        set({ busy: true, error: null })
        try {
          const created = await towersApi.create(input)
          try {
            localStorage.setItem(TOWER_STORAGE_KEY, created.id)
          } catch {
            /* storage unavailable: the tower still loads for this session */
          }
          set({ building: null, templates: {} })
          await refreshLive(created.id)
        } catch (error) {
          set({ error: error instanceof Error ? error.message : 'Could not create the tower' })
        }
        set({ busy: false })
        return
      }
      const tower: TowerSpec = { ...input, id: `demo-tower-${Date.now()}` }
      const slots: SlotSpec[] = Array.from({ length: input.total_floors }, (_, index) => ({
        floor_number: index + 1,
        label: index === 0 ? 'Ground' : `Floor ${index + 1}`,
        template_id: null,
        floor_height_m: null,
        unit_prefix: null,
        unit_code_overrides: {},
        alignment_offset_xy: [0, 0],
        alignment_source: 'AUTO',
      }))
      set({ templates: {}, activeFloor: 1 })
      applyDemo({ tower, slots, specs: [] })
    },

    uploadFloor: async (input) => {
      const { mode, demo, building } = get()
      const label = input.label || (input.floorStart === input.floorEnd ? `Floor ${input.floorStart}` : `Floors ${input.floorStart}-${input.floorEnd}`)
      const portal = usePortalStore.getState()
      portal.setJob('PARSING', label)
      if (mode === 'live' && building) {
        if (!input.file) {
          set({ error: 'Choose a drawing to upload' })
          return
        }
        set({ busy: true, error: null })
        try {
          await towersApi.uploadFloor(building.tower.id, { ...input, file: input.file })
          await refreshLive(building.tower.id)
        } catch (error) {
          portal.setJob('FAILED', label)
          set({ error: error instanceof Error ? error.message : 'Upload failed' })
        }
        set({ busy: false })
        return
      }
      if (!demo) return
      const lastFloor = input.scope === 'TYPICAL_FLOOR_RANGE' ? input.floorEnd : input.floorStart
      const first = input.floorStart
      const kind = (input.file?.name ?? '').toLowerCase().includes('pent') || lastFloor === demo.tower.total_floors ? 'penthouse' : 'typical'
      const id = `tpl-${Date.now()}`
      const floors = new Set(Array.from({ length: lastFloor - first + 1 }, (_, i) => first + i))
      const processing: TemplateSpec = { id, label, status: 'PROCESSING', bake_status: 'PENDING', manifest_path: null, unit_shells: [] }
      applyDemo({
        ...demo,
        specs: [...demo.specs, processing],
        slots: demo.slots.map((slot) => (floors.has(slot.floor_number) ? { ...slot, template_id: id } : slot)),
      })
      set({ activeFloor: first })
      setTimeout(() => {
        const current = get().demo
        if (!current) return
        const manifest = makeDemoTemplate(kind, id)
        set({ templates: { ...get().templates, [id]: manifest } })
        applyDemo({
          ...current,
          specs: current.specs.map((spec) =>
            spec.id === id ? { ...spec, status: 'READY', unit_shells: manifest.unit_shells.map((u) => ({ local_id: u.local_id })) } : spec,
          ),
        })
        usePortalStore.getState().setJob('READY', label)
      }, DEMO_PROCESSING_MS)
    },

    patchFloor: async (floor, patch) => {
      const { mode, demo, building } = get()
      if (mode === 'live' && building) {
        try {
          set({ building: await towersApi.patchFloor(building.tower.id, floor, patch), error: null })
        } catch (error) {
          set({ error: error instanceof Error ? error.message : 'Could not update the floor' })
        }
        return
      }
      if (!demo) return
      applyDemo({
        ...demo,
        slots: demo.slots.map((slot) => {
          if (slot.floor_number !== floor) return slot
          return {
            ...slot,
            label: patch.label ?? slot.label,
            floor_height_m: patch.reset_floor_height ? null : (patch.floor_height_m ?? slot.floor_height_m),
            alignment_offset_xy: patch.alignment_offset_xy ?? (patch.reset_alignment ? [0, 0] : slot.alignment_offset_xy),
            alignment_source: patch.alignment_offset_xy ? 'MANUAL' : patch.reset_alignment ? 'AUTO' : slot.alignment_source,
          }
        }),
      })
    },
  }
})
