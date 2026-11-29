import { useMemo } from 'react'
import { applyRig } from '../engine/lighting'
import { useSceneStore } from '../store/scene-store'
import { useTowerStore } from '../store/tower-store'
import type { LightingSpec } from '../types/contracts'

/** The studio's resolved lighting for the tower, re-derived through the HITL rig when the operator edits it. */
export function useLightingSpec(): LightingSpec | null {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const override = useSceneStore((state) => state.hitlPatch.lighting_rig)
  return useMemo(() => {
    const ready = building?.slots.find((slot) => slot.status === 'READY' && slot.template_id && templates[slot.template_id])
    const base = ready?.template_id ? templates[ready.template_id]?.lighting : undefined
    if (!base) return null
    return override ? applyRig(base, override) : base
  }, [building, templates, override])
}
