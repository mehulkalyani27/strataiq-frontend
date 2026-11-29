import { useMemo } from 'react'
import { bundleAssetUrl } from '../lib/bundle-assets'
import { useTowerStore } from '../store/tower-store'

export interface ShowcaseAssets {
  walkableUrl: string | null
  specUrl: string | null
  modelUrl: string | null
}

const NONE: ShowcaseAssets = { walkableUrl: null, specUrl: null, modelUrl: null }

export function showcaseAssetsFor(manifestPath: string | null, assets: Record<string, string | null> | undefined): ShowcaseAssets {
  if (!manifestPath || !assets) return NONE
  const url = (key: string) => (assets[key] ? bundleAssetUrl(manifestPath, assets[key]) : null)
  return { walkableUrl: url('walkable_html'), specUrl: url('drawing_spec_md'), modelUrl: url('scene_glb') }
}

/** Generated files of the active floor's template; all null in demo mode, where nothing was generated. */
export function useShowcaseAssets(floor?: number): ShowcaseAssets {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  const activeFloor = useTowerStore((state) => state.activeFloor)
  const mode = useTowerStore((state) => state.mode)
  const target = floor ?? activeFloor
  return useMemo(() => {
    if (mode !== 'live' || !building) return NONE
    const templateId = building.slots.find((slot) => slot.floor_number === target)?.template_id
    if (!templateId) return NONE
    const entry = building.templates.find((template) => template.id === templateId)
    return showcaseAssetsFor(entry?.manifest_path ?? null, templates[templateId]?.assets)
  }, [mode, building, templates, target])
}
