import { selectNeedsAiApproval, useSceneStore } from '../../store/scene-store'
import { DEFAULT_LIGHTING_RIG, LIGHTING_RANGES } from '../../types/scene'
import { Button } from '../ui/button'

export function OverridePanel() {
  const patch = useSceneStore((state) => state.hitlPatch)
  const needsApproval = useSceneStore(selectNeedsAiApproval)
  const stagedAssetsVisible = useSceneStore((state) => state.stagedAssetsVisible)
  const { patchLightingRig, removeMaterialBinding, toggleStagedAssetsVisible, approveAiDraft } =
    useSceneStore.getState()
  const rig = patch.lighting_rig ?? DEFAULT_LIGHTING_RIG
  const audit = patch.ai_design_audit

  return (
    <aside className="w-72 space-y-4 border-l border-slate-800 p-4 text-sm">
      {audit && (
        <div className="rounded border border-amber-500/50 bg-amber-500/10 p-3">
          <p className="font-medium">AI Design Draft</p>
          <p className="text-slate-300">
            {audit.provider} · {audit.model_id}
          </p>
          <p className="text-slate-300">
            {audit.human_approved ? 'Approved by human' : 'Pending human approval'}
          </p>
          {needsApproval && (
            <Button className="mt-2" onClick={approveAiDraft}>
              Approve draft
            </Button>
          )}
          <p className="mt-2 text-xs text-slate-400">Your edits always override AI suggestions.</p>
        </div>
      )}

      <section className="space-y-2">
        <h2 className="font-medium">Lighting rig</h2>
        <label className="block">
          HDRI preset
          <input
            value={rig.hdri_preset}
            onChange={(event) => patchLightingRig({ hdri_preset: event.target.value })}
            className="w-full rounded bg-slate-800 px-2 py-1"
          />
        </label>
        <label className="block">
          Sun elevation ({rig.sun_elevation_deg}°)
          <input
            type="range"
            {...LIGHTING_RANGES.sunElevationDeg}
            value={rig.sun_elevation_deg}
            onChange={(event) => patchLightingRig({ sun_elevation_deg: Number(event.target.value) })}
            className="w-full"
          />
        </label>
        <label className="block">
          Exposure ({rig.exposure})
          <input
            type="range"
            {...LIGHTING_RANGES.exposure}
            value={rig.exposure}
            onChange={(event) => patchLightingRig({ exposure: Number(event.target.value) })}
            className="w-full"
          />
        </label>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Material presets</h2>
        {patch.material_bindings.length === 0 && <p className="text-slate-400">No bindings</p>}
        <ul className="space-y-1">
          {patch.material_bindings.map((binding, index) => (
            <li key={`${binding.anchor.semantic_path}-${binding.surface_class}`} className="flex justify-between">
              <span>
                {binding.anchor.semantic_path ?? binding.anchor.global_id} → {binding.preset_id}
              </span>
              <button type="button" onClick={() => removeMaterialBinding(index)} aria-label="Remove binding">
                ×
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={stagedAssetsVisible} onChange={toggleStagedAssetsVisible} />
          Show staged assets ({patch.staging_assets.length})
        </label>
      </section>
    </aside>
  )
}
