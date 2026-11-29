import { create } from 'zustand'
import type { HitlOverridePatch, LightingRig, UnitStatus } from '../types/contracts'
import {
  DEFAULT_LIGHTING_RIG,
  EMPTY_HITL_PATCH,
  type CameraMode,
} from '../types/scene'

interface SceneState {
  selectedUnitId: string | null
  activeFloor: number
  cameraMode: CameraMode
  hitlPatch: HitlOverridePatch
  stagedAssetsVisible: boolean
  unitStatuses: Readonly<Record<string, UnitStatus>>
}

interface SceneActions {
  selectUnit: (unitId: string | null) => void
  setActiveFloor: (floor: number) => void
  setCameraMode: (mode: CameraMode) => void
  loadHitlPatch: (patch: HitlOverridePatch) => void
  patchLightingRig: (patch: Partial<LightingRig>) => void
  removeMaterialBinding: (index: number) => void
  toggleStagedAssetsVisible: () => void
  approveAiDraft: () => void
  setUnitStatus: (unitId: string, status: UnitStatus) => void
}

export const useSceneStore = create<SceneState & SceneActions>((set) => ({
  selectedUnitId: null,
  activeFloor: 0,
  cameraMode: 'ORBIT',
  hitlPatch: EMPTY_HITL_PATCH,
  stagedAssetsVisible: true,
  unitStatuses: {},
  selectUnit: (unitId) => set({ selectedUnitId: unitId }),
  setActiveFloor: (floor) => set({ activeFloor: floor }),
  setCameraMode: (mode) => set({ cameraMode: mode }),
  loadHitlPatch: (patch) => set({ hitlPatch: patch }),
  patchLightingRig: (patch) =>
    set((state) => ({
      hitlPatch: {
        ...state.hitlPatch,
        lighting_rig: { ...(state.hitlPatch.lighting_rig ?? DEFAULT_LIGHTING_RIG), ...patch },
      },
    })),
  removeMaterialBinding: (index) =>
    set((state) => ({
      hitlPatch: {
        ...state.hitlPatch,
        material_bindings: state.hitlPatch.material_bindings.filter((_, i) => i !== index),
      },
    })),
  toggleStagedAssetsVisible: () => set((state) => ({ stagedAssetsVisible: !state.stagedAssetsVisible })),
  approveAiDraft: () =>
    set((state) => ({
      hitlPatch: state.hitlPatch.ai_design_audit
        ? {
            ...state.hitlPatch,
            ai_design_audit: { ...state.hitlPatch.ai_design_audit, human_approved: true },
          }
        : state.hitlPatch,
    })),
  setUnitStatus: (unitId, status) =>
    set((state) => ({ unitStatuses: { ...state.unitStatuses, [unitId]: status } })),
}))

export const selectNeedsAiApproval = (state: SceneState): boolean =>
  state.hitlPatch.ai_design_audit !== null && !state.hitlPatch.ai_design_audit.human_approved
