import { create } from 'zustand'
import { inventoryApi } from '../api/inventory-api'
import { towersApi } from '../api/towers-api'
import { ENV } from '../config/env'
import { inspectSource } from '../lib/source-format'
import { disposeTemplateGeometry } from '../engine/template-geometry'
import type { BuildingManifest, TemplateManifest, Unit } from '../types/contracts'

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
  buildShowcase: (file: File) => Promise<void>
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

function rememberTowerId(towerId: string): void {
  try {
    localStorage.setItem(TOWER_STORAGE_KEY, towerId)
  } catch {
    /* storage unavailable: the building still loads for this session */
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

  const refresh = async (towerId: string): Promise<void> => {
    clearTimeout(pollTimer)
    try {
      const building = await towersApi.getBuilding(towerId)
      await loadTemplates(building)
      await loadUnits(towerId)
      const active = get().activeFloor
      const activeSlot = building.slots.find((slot) => slot.floor_number === active)
      set({ building, status: 'ready', error: null, activeFloor: activeSlot?.status === 'READY' ? active : firstPlayableFloor(building) })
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

    buildShowcase: async (file) => {
      set({ busy: true, error: null })
      try {
        await inspectSource(file)
        const accepted = await towersApi.createShowcase(file)
        rememberTowerId(accepted.tower_id)
        clearTimeout(pollTimer)
        Object.values(get().templates).forEach(disposeTemplateGeometry)
        set({ building: null, templates: {}, units: [], activeFloor: 1, status: 'loading' })
        await refresh(accepted.tower_id)
      } catch (error) {
        set({ error: toError(error), status: get().building ? 'ready' : 'no-tower' })
      }
      set({ busy: false })
    },
  }
})
