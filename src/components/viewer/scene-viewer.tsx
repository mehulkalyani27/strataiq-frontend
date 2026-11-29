import { useCallback, useMemo, useState } from 'react'
import { probeWebgl } from '../../lib/webgl'
import { ModelMissingError, type WebGLError } from '../../lib/viewer-errors'
import { useSceneStore } from '../../store/scene-store'
import { useTowerStore } from '../../store/tower-store'
import { ErrorBoundary } from '../layout/error-boundary'
import { ErrorPanel } from '../ui/error-panel'
import { WalkableCanvas } from './walkable-canvas'

const MODEL_ASSET_KEY = 'scene_glb'

function useMissingModels(): ModelMissingError | null {
  const building = useTowerStore((state) => state.building)
  const templates = useTowerStore((state) => state.templates)
  return useMemo(() => {
    const floors: number[] = []
    const templateIds = new Set<string>()
    for (const slot of building?.slots ?? []) {
      const template = slot.status === 'READY' && slot.template_id ? templates[slot.template_id] : undefined
      if (!template || template.assets[MODEL_ASSET_KEY]) continue
      floors.push(slot.floor_number)
      templateIds.add(template.template_id)
    }
    return floors.length ? new ModelMissingError(MODEL_ASSET_KEY, floors, [...templateIds]) : null
  }, [building, templates])
}

function QualityNote() {
  const note = useSceneStore((state) => state.qualityNote)
  if (!note) return null
  return <p className="eyebrow pointer-events-none absolute bottom-24 end-4 rounded-full border border-hairline bg-white/90 px-3 py-1.5">{note}</p>
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-0 flex items-center justify-center p-6 pt-24">{children}</div>
}

export function SceneViewer() {
  const [attempt, setAttempt] = useState(0)
  const [contextLost, setContextLost] = useState<WebGLError | null>(null)
  const unsupported = useMemo(() => probeWebgl(), [attempt])
  const missing = useMissingModels()
  const hasReadyFloor = useTowerStore((state) => state.building?.slots.some((slot) => slot.status === 'READY') ?? false)
  const retry = useCallback(() => {
    setContextLost(null)
    setAttempt((value) => value + 1)
  }, [])

  const failure = unsupported ?? contextLost
  if (failure) {
    return (
      <Centered>
        <ErrorPanel title="3D viewer unavailable" error={failure} onRetry={retry} className="w-full max-w-2xl" />
      </Centered>
    )
  }
  if (missing) {
    return (
      <Centered>
        <ErrorPanel title="3D viewer cannot render" error={missing} className="w-full max-w-2xl" />
      </Centered>
    )
  }
  if (!hasReadyFloor) {
    return (
      <Centered>
        <ErrorPanel title="Nothing to render" error={new Error('No floor has finished processing yet')} className="w-full max-w-2xl" />
      </Centered>
    )
  }
  return (
    <ErrorBoundary key={attempt} title="3D viewer failed">
      <WalkableCanvas onContextLost={setContextLost} />
      <QualityNote />
    </ErrorBoundary>
  )
}
