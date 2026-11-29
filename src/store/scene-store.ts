import { create } from 'zustand'
import { DEMO_AI_PATCH, DEMO_LISTINGS } from '../data/demo-residence'
import type { HitlOverridePatch, LightingRig, UnitStatus } from '../types/contracts'
import { DEFAULT_LIGHTING_RIG, type CameraMode } from '../types/scene'

const SPAWN_WAYPOINT_ID = 'spawn'

interface SceneState {
  selectedUnitId: string | null
  hoveredUnitId: string | null
  activeFloor: number
  cameraMode: CameraMode
  hitlPatch: HitlOverridePatch
  stagedAssetsVisible: boolean
  walkTarget: [number, number] | null
  tourLabel: string | null
  unitStatuses: Readonly<Record<string, UnitStatus>>
}

interface SceneActions {
  selectUnit: (unitId: string | null) => void
  hoverUnit: (unitId: string | null) => void
  setActiveFloor: (floor: number) => void
  setCameraMode: (mode: CameraMode) => void
  loadHitlPatch: (patch: HitlOverridePatch) => void
  patchLightingRig: (patch: Partial<LightingRig>) => void
  applyLightingRig: (rig: LightingRig) => void
  bindMaterial: (semanticPath: string, surfaceClass: string, presetId: string) => void
  setSpawn: (position: [number, number, number]) => void
  toggleStagedAssetsVisible: () => void
  setWalkTarget: (target: [number, number] | null) => void
  setTourLabel: (label: string | null) => void
  setAiApproved: (approved: boolean) => void
  setUnitStatus: (unitId: string, status: UnitStatus) => void
}

const initialStatuses = Object.fromEntries(DEMO_LISTINGS.map((unit) => [unit.id, unit.status])) as Record<
  string,
  UnitStatus
>

export const useSceneStore = create<SceneState & SceneActions>((set) => ({
  selectedUnitId: null,
  hoveredUnitId: null,
  activeFloor: 0,
  cameraMode: 'ORBIT',
  hitlPatch: DEMO_AI_PATCH,
  stagedAssetsVisible: true,
  walkTarget: null,
  tourLabel: null,
  unitStatuses: initialStatuses,
  selectUnit: (unitId) => set({ selectedUnitId: unitId }),
  hoverUnit: (unitId) => set({ hoveredUnitId: unitId }),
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
  setAiApproved: (approved) =>
    set((state) => ({
      hitlPatch: state.hitlPatch.ai_design_audit
        ? { ...state.hitlPatch, ai_design_audit: { ...state.hitlPatch.ai_design_audit, human_approved: approved } }
        : state.hitlPatch,
    })),
  setUnitStatus: (unitId, status) =>
    set((state) => ({ unitStatuses: { ...state.unitStatuses, [unitId]: status } })),
}))

export const selectNeedsAiApproval = (state: SceneState): boolean =>
  state.hitlPatch.ai_design_audit !== null && !state.hitlPatch.ai_design_audit.human_approved
