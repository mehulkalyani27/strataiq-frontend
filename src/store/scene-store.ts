import { create } from 'zustand'
import type { HitlOverridePatch, LightingRig } from '../types/contracts'
import { DEFAULT_LIGHTING_RIG, EMPTY_HITL_PATCH, type CameraMode } from '../types/scene'

const SPAWN_WAYPOINT_ID = 'spawn'

interface SceneState {
  selectedUnitId: string | null
  hoveredUnitId: string | null
  cameraMode: CameraMode
  hitlPatch: HitlOverridePatch
  stagedAssetsVisible: boolean
  walkTarget: [number, number] | null
  tourLabel: string | null
  qualityNote: string | null
}

interface SceneActions {
  selectUnit: (unitId: string | null) => void
  hoverUnit: (unitId: string | null) => void
  setCameraMode: (mode: CameraMode) => void
  patchLightingRig: (patch: Partial<LightingRig>) => void
  applyLightingRig: (rig: LightingRig) => void
  bindMaterial: (semanticPath: string, surfaceClass: string, presetId: string) => void
  setSpawn: (position: [number, number, number]) => void
  toggleStagedAssetsVisible: () => void
  setWalkTarget: (target: [number, number] | null) => void
  setTourLabel: (label: string | null) => void
  setQualityNote: (note: string | null) => void
  setAiApproved: (approved: boolean) => void
}

export const useSceneStore = create<SceneState & SceneActions>((set) => ({
  selectedUnitId: null,
  hoveredUnitId: null,
  qualityNote: null,
  cameraMode: 'ORBIT',
  hitlPatch: EMPTY_HITL_PATCH,
  stagedAssetsVisible: true,
  walkTarget: null,
  tourLabel: null,
  selectUnit: (unitId) => set({ selectedUnitId: unitId }),
  hoverUnit: (unitId) => set({ hoveredUnitId: unitId }),
  setCameraMode: (mode) => set({ cameraMode: mode }),
  patchLightingRig: (patch) =>
    set((state) => ({
      hitlPatch: {
        ...state.hitlPatch,
        lighting_rig: { ...(state.hitlPatch.lighting_rig ?? DEFAULT_LIGHTING_RIG), ...patch },
      },
    })),
  applyLightingRig: (rig) => set((state) => ({ hitlPatch: { ...state.hitlPatch, lighting_rig: rig } })),
  bindMaterial: (semanticPath, surfaceClass, presetId) =>
    set((state) => ({
      hitlPatch: {
        ...state.hitlPatch,
        material_bindings: [
          ...state.hitlPatch.material_bindings.filter(
            (binding) => !(binding.anchor.semantic_path === semanticPath && binding.surface_class === surfaceClass),
          ),
          {
            anchor: { global_id: null, semantic_path: semanticPath, centroid: null },
            surface_class: surfaceClass,
            preset_id: presetId,
          },
        ],
      },
    })),
  setSpawn: (position) =>
    set((state) => ({
      hitlPatch: {
        ...state.hitlPatch,
        camera_waypoints: [
          { id: SPAWN_WAYPOINT_ID, label: 'Spawn', position_xyz: position, look_at_xyz: [position[0], position[1], 0] },
          ...state.hitlPatch.camera_waypoints.filter((waypoint) => waypoint.id !== SPAWN_WAYPOINT_ID),
        ],
      },
    })),
  toggleStagedAssetsVisible: () => set((state) => ({ stagedAssetsVisible: !state.stagedAssetsVisible })),
  setWalkTarget: (target) => set({ walkTarget: target }),
  setTourLabel: (label) => set({ tourLabel: label }),
  setQualityNote: (note) => set({ qualityNote: note }),
  setAiApproved: (approved) =>
    set((state) => ({
      hitlPatch: state.hitlPatch.ai_design_audit
        ? { ...state.hitlPatch, ai_design_audit: { ...state.hitlPatch.ai_design_audit, human_approved: approved } }
        : state.hitlPatch,
    })),
}))

export const selectNeedsAiApproval = (state: SceneState): boolean =>
  state.hitlPatch.ai_design_audit !== null && !state.hitlPatch.ai_design_audit.human_approved
