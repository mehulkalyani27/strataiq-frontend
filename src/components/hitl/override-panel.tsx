import { Rocket } from 'lucide-react'
import { DEMO_AI_LIGHTING, LIGHTING_MOODS, MATERIAL_SWATCHES } from '../../data/demo-residence'
import { selectNeedsAiApproval, useSceneStore } from '../../store/scene-store'
import { DEFAULT_LIGHTING_RIG, LIGHTING_RANGES } from '../../types/scene'
import { Button } from '../ui/button'
import { LabeledSlider } from '../ui/labeled-slider'
import { AiDraftCard } from './ai-draft-card'
import { DesignSummaryCard } from './design-summary-card'
import { MaterialSwatchPicker } from './material-swatch-picker'

interface OverridePanelProps {
  onPublish: () => void
  publishing: boolean
}

const SECTION_TITLE = 'eyebrow mb-3'

export function OverridePanel({ onPublish, publishing }: OverridePanelProps) {
  const patch = useSceneStore((state) => state.hitlPatch)
  const needsApproval = useSceneStore(selectNeedsAiApproval)
  const stagedAssetsVisible = useSceneStore((state) => state.stagedAssetsVisible)
  const { patchLightingRig, applyLightingRig, bindMaterial, setSpawn, toggleStagedAssetsVisible } = useSceneStore.getState()

  const rig = patch.lighting_rig ?? DEFAULT_LIGHTING_RIG
  const boundPreset = (path: string) => patch.material_bindings.find((item) => item.anchor.semantic_path === path)?.preset_id
  const spawn = patch.camera_waypoints.find((waypoint) => waypoint.id === 'spawn')
  const [spawnX, spawnY, spawnZ] = spawn?.position_xyz ?? [0, 1.6, 17]

  return (
    <div className="space-y-7 p-5">
      <header>
        <p className="eyebrow">Human-in-the-loop</p>
        <h2 className="mt-1 font-display text-3xl font-light">Staging Inspector</h2>
      </header>

      <AiDraftCard />

      <DesignSummaryCard />

      <section>
        <p className={SECTION_TITLE}>Finishes</p>
        <div className="space-y-5">
          <MaterialSwatchPicker
            title="Floors"
            swatches={MATERIAL_SWATCHES.floors}
            selectedId={boundPreset('floors')}
            onSelect={(presetId) => bindMaterial('floors', 'IfcSlab', presetId)}
          />
          <MaterialSwatchPicker
            title="Facade & walls"
            swatches={MATERIAL_SWATCHES.walls}
            selectedId={boundPreset('facade')}
            onSelect={(presetId) => bindMaterial('facade', 'IfcWall', presetId)}
          />
        </div>
      </section>

      <section>
        <p className={SECTION_TITLE}>Lighting rig</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {LIGHTING_MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              onClick={() => applyLightingRig(mood.rig)}
              className={`rounded-full border px-3 py-1 text-xs transition-colors duration-300 ${
                rig.hdri_preset === mood.rig.hdri_preset ? 'border-ink bg-ink text-paper' : 'border-hairline text-stone hover:border-ink hover:text-ink'
              }`}
            >
              {mood.label}
            </button>
          ))}
        </div>
        <div className="space-y-4">
          <LabeledSlider label="Sun elevation" unit="°" value={rig.sun_elevation_deg} {...LIGHTING_RANGES.sunElevationDeg} onChange={(value) => patchLightingRig({ sun_elevation_deg: value })} />
          <LabeledSlider label="Warmth" unit=" K" value={rig.room_light_kelvin} {...LIGHTING_RANGES.kelvin} onChange={(value) => patchLightingRig({ room_light_kelvin: value })} />
          <LabeledSlider label="Lightmap exposure" value={rig.exposure} {...LIGHTING_RANGES.exposure} onChange={(value) => patchLightingRig({ exposure: value })} />
        </div>
        <button type="button" onClick={() => applyLightingRig(DEMO_AI_LIGHTING)} className="mt-3 text-xs text-stone underline-offset-4 hover:text-ink hover:underline">
          Reset to AI suggestion
        </button>
      </section>

      <section>
        <p className={SECTION_TITLE}>Staging</p>
        <label className="flex cursor-pointer items-center justify-between text-sm">
          <span>Show staged furniture <span className="numeric text-stone">({patch.staging_assets.length})</span></span>
          <input type="checkbox" role="switch" checked={stagedAssetsVisible} onChange={toggleStagedAssetsVisible} className="h-5 w-9 cursor-pointer accent-patina" />
        </label>
      </section>

      <section>
        <p className={SECTION_TITLE}>Spawn point</p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'X', value: spawnX, set: (value: number) => setSpawn([value, spawnY, spawnZ]) },
            { label: 'Y', value: spawnY, set: (value: number) => setSpawn([spawnX, value, spawnZ]) },
            { label: 'Z', value: spawnZ, set: (value: number) => setSpawn([spawnX, spawnY, value]) },
          ].map((axis) => (
            <label key={axis.label} className="block">
              <span className="eyebrow">{axis.label}</span>
              <input
                type="number"
                step={0.5}
                value={axis.value}
                onChange={(event) => axis.set(Number(event.target.value))}
                className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-1 text-sm outline-none focus:border-brass"
              />
            </label>
          ))}
        </div>
      </section>

      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-hairline bg-paper/90 p-5 backdrop-blur">
        <Button className="w-full" disabled={needsApproval || publishing} onClick={onPublish}>
          <Rocket size={16} /> {publishing ? 'Publishing…' : 'Publish Live Showcase'}
        </Button>
        {needsApproval && <p className="mt-2 text-center text-xs text-stone">Approve the AI draft to unlock publishing.</p>}
      </div>
    </div>
  )
}
