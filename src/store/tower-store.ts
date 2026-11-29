import { create } from 'zustand'
import { inventoryApi } from '../api/inventory-api'
import { towersApi, type CreateTowerInput, type FloorPatchInput, type FloorUploadInput } from '../api/towers-api'
import { ENV } from '../config/env'
import { disposeTemplateGeometry } from '../engine/template-geometry'
import type { BuildingManifest, PipelineStage, TemplateManifest, Unit } from '../types/contracts'
import { usePortalStore } from './portal-store'

const POLL_INTERVAL_MS = 2500
const TOWER_STORAGE_KEY = 'strataiq.towerId'

export type TowerStatus = 'idle' | 'loading' | 'no-tower' | 'ready' | 'error'

interface TowerState {
  status: TowerStatus
  building: BuildingManifest | null
  templates: Record<string, TemplateManifest>
  units: Unit[]
  unitsError: Error | null
  activeFloor: number
  busy: boolean
  error: Error | null
}

interface TowerActions {
  ensureLoaded: () => Promise<void>
  setActiveFloor: (floor: number) => void
  createTower: (input: CreateTowerInput) => Promise<void>
  uploadFloor: (input: Omit<FloorUploadInput, 'file'> & { file: File | null }) => Promise<void>
  patchFloor: (floor: number, patch: FloorPatchInput) => Promise<void>
}

let pollTimer: ReturnType<typeof setTimeout> | undefined

const toError = (error: unknown): Error => (error instanceof Error ? error : new Error(String(error)))

function readStoredTowerId(): string | undefined {
  try {
    return localStorage.getItem(TOWER_STORAGE_KEY) ?? ENV.TOWER_ID
  } catch {
    return ENV.TOWER_ID
  }
}

function firstPlayableFloor(building: BuildingManifest): number {
  return building.slots.find((slot) => slot.status === 'READY')?.floor_number ?? 1
}

export const useTowerStore = create<TowerState & TowerActions>((set, get) => {
  const loadTemplates = async (building: BuildingManifest) => {
    const known = get().templates
    const missing = building.templates.filter((t) => t.status === 'READY' && t.manifest_path && !known[t.id])
    const loaded = await Promise.all(
      missing.map(async (t) => [t.id, await towersApi.fetchTemplateManifest(t.manifest_path ?? '')] as const),
    )
    if (loaded.length) set({ templates: { ...known, ...Object.fromEntries(loaded) } })
  }

  const loadUnits = async (towerId: string) => {
    try {
      set({ units: await inventoryApi.listUnits(towerId), unitsError: null })
    } catch (error) {
      set({ units: [], unitsError: toError(error) })
    }
  }

  const syncJobStage = (building: BuildingManifest) => {
    const portal = usePortalStore.getState()
    if (!portal.jobLabel) return
    const statuses = building.slots.map((slot) => slot.status)
    const stage: PipelineStage = statuses.includes('FAILED') ? 'FAILED' : statuses.includes('PROCESSING') ? 'RECONSTRUCTING' : 'READY'
    portal.setJob(stage, portal.jobLabel)
  }

  const refresh = async (towerId: string): Promise<void> => {
    clearTimeout(pollTimer)
    try {
      const building = await towersApi.getBuilding(towerId)
      await loadTemplates(building)
      await loadUnits(towerId)
      const active = get().activeFloor
      const activeSlot = building.slots.find((slot) => slot.floor_number === active)
      set({ building, status: 'ready', error: null, activeFloor: activeSlot?.status === 'READY' ? active : firstPlayableFloor(building) })
      syncJobStage(building)
      if (building.slots.some((slot) => slot.status === 'PROCESSING')) {
        pollTimer = setTimeout(() => void refresh(towerId), POLL_INTERVAL_MS)
      }
    } catch (error) {
      set({ error: toError(error), status: get().building ? 'ready' : 'error' })
    }
  }

  return {
    status: 'idle',
    building: null,
    templates: {},
    units: [],
    unitsError: null,
    activeFloor: 1,
    busy: false,
    error: null,

    ensureLoaded: async () => {
      if (get().building || get().status === 'loading') return
      const towerId = readStoredTowerId()
      if (!towerId) {
        set({ status: 'no-tower', error: null })
        return
      }
      set({ status: 'loading', busy: true, error: null })
      await refresh(towerId)
      set({ busy: false })
    },

    setActiveFloor: (floor) => set({ activeFloor: floor }),

    createTower: async (input) => {
      set({ busy: true, error: null })
      try {
        const created = await towersApi.create(input)
        try {
          localStorage.setItem(TOWER_STORAGE_KEY, created.id)
        } catch {
          /* storage unavailable: the tower still loads for this session */
        }
        Object.values(get().templates).forEach(disposeTemplateGeometry)
        set({ building: null, templates: {}, units: [], status: 'loading' })
        await refresh(created.id)
      } catch (error) {
        set({ error: toError(error), status: get().building ? 'ready' : 'no-tower' })
      }
      set({ busy: false })
    },

    uploadFloor: async (input) => {
      const { building } = get()
      if (!building) return
      if (!input.file) {
        set({ error: new Error('Choose a drawing to upload') })
        return
      }
      const label = input.label || (input.floorStart === input.floorEnd ? `Floor ${input.floorStart}` : `Floors ${input.floorStart}-${input.floorEnd}`)
      const portal = usePortalStore.getState()
      portal.setJob('PARSING', label)
      set({ busy: true, error: null })
      try {
        await towersApi.uploadFloor(building.tower.id, { ...input, file: input.file })
        await refresh(building.tower.id)
      } catch (error) {
        portal.setJob('FAILED', label)
        set({ error: toError(error) })
      }
      set({ busy: false })
    },

    patchFloor: async (floor, patch) => {
      const { building } = get()
      if (!building) return
      try {
        set({ building: await towersApi.patchFloor(building.tower.id, floor, patch), error: null })
      } catch (error) {
        set({ error: toError(error) })
      }
    },
  }
})
