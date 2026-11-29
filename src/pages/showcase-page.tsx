import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Fallback2dView } from '../components/viewer/fallback-2d-view'
import { WalkableCanvas } from '../components/viewer/walkable-canvas'
import { useSceneStore } from '../store/scene-store'

export function ShowcasePage() {
  const { slug } = useParams<{ slug: string }>()
  const [useFallback, setUseFallback] = useState(false)
  const selectedUnitStatus = useSceneStore((state) =>
    state.selectedUnitId ? state.unitStatuses[state.selectedUnitId] : undefined,
  )
  return (
    <div className="relative h-[calc(100vh-3.5rem)]">
      {useFallback ? (
        <Fallback2dView />
      ) : (
        <WalkableCanvas onContextLost={() => setUseFallback(true)} />
      )}
      <div className="absolute left-4 top-4 rounded bg-slate-900/80 px-3 py-2 text-sm">
        {slug} · {selectedUnitStatus ?? 'Select a unit'}
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 px-4 py-2 text-sm">
        Broker attribution
      </div>
    </div>
  )
}
