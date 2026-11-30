import { ArrowUpRight, FileText, Footprints, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useShowcaseAssets } from '../../hooks/use-showcase-assets'
import { useTowerStore } from '../../store/tower-store'
import { ErrorPanel } from '../ui/error-panel'
import { DrawingDropzone } from './drawing-dropzone'
import { DrawingSpecInspector } from './drawing-spec-inspector'

type Phase = 'empty' | 'uploading' | 'building' | 'ready' | 'failed'

function usePhase(): Phase {
  const busy = useTowerStore((state) => state.busy)
  const building = useTowerStore((state) => state.building)
  if (busy) return 'uploading'
  if (!building) return 'empty'
  if (building.slots.some((slot) => slot.status === 'FAILED')) return 'failed'
  if (building.slots.some((slot) => slot.status === 'PROCESSING')) return 'building'
  return 'ready'
}

function Progress({ label }: { label: string }) {
  return (
    <div className="glass flex items-center gap-4 rounded-3xl p-6" role="status">
      <Loader2 className="animate-spin text-azure" size={28} />
      <div>
        <p className="font-display text-lg font-semibold">{label}</p>
        <p className="text-sm text-stone">Validate → drawing_spec.md → AI design → 3D model → walkable website. This page updates by itself.</p>
      </div>
    </div>
  )
}

/** The whole product in one step: drop a file, wait once, then one tap opens the live walkable building. */
export function ShowcaseLauncher() {
  const phase = usePhase()
  const building = useTowerStore((state) => state.building)
  const error = useTowerStore((state) => state.error)
  const buildShowcase = useTowerStore((state) => state.buildShowcase)
  const { walkableUrl, specUrl } = useShowcaseAssets()
  const [inspecting, setInspecting] = useState(false)
  const failure = building?.templates.find((template) => template.status === 'FAILED')?.error

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {phase === 'ready' && building && walkableUrl && (
        <div className="glass rise rounded-3xl p-6 sm:p-8">
          <p className="eyebrow text-patina">Ready</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">{building.tower.name}</h2>
          <p className="numeric mt-1 text-sm text-stone">
            {building.tower.total_floors} floor{building.tower.total_floors === 1 ? '' : 's'} · {building.total_height_m.toFixed(1)} m
          </p>
          <a
            href={walkableUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-azure px-6 py-4 text-lg font-semibold text-white shadow-[0_16px_36px_-14px_rgb(47_107_255/0.8)] transition-colors hover:bg-ink"
          >
            <Footprints size={20} /> Walk the building <ArrowUpRight size={18} />
          </a>
          <div className="mt-3 flex flex-wrap justify-center gap-4 text-sm">
            <Link to={`/showcase/${building.tower.id}`} className="text-stone hover:text-ink">
              Open in the native viewer
            </Link>
            {specUrl && (
              <button type="button" onClick={() => setInspecting(true)} className="inline-flex items-center gap-1 text-stone hover:text-ink">
                <FileText size={14} /> drawing_spec.md
              </button>
            )}
          </div>
          {inspecting && specUrl && <DrawingSpecInspector url={specUrl} title={building.tower.name} onClose={() => setInspecting(false)} />}
        </div>
      )}
      {phase === 'uploading' && <Progress label="Checking and uploading the file…" />}
      {phase === 'building' && <Progress label={`Building ${building?.tower.name ?? 'the showcase'}…`} />}
      {phase === 'failed' && (
        <ErrorPanel title="The pipeline stopped" error={new Error(failure ?? 'The pipeline failed without a reported reason.')} />
      )}
      {error && phase !== 'uploading' && <ErrorPanel title="Could not build the showcase" error={error} />}
      {phase !== 'uploading' && phase !== 'building' && (
        <DrawingDropzone onFile={(file) => void buildShowcase(file)} compact={phase === 'ready'} />
      )}
    </div>
  )
}
