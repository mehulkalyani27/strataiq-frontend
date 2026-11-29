import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { projectsApi } from '../api/projects-api'
import { AlignmentAdjuster } from '../components/hitl/alignment-adjuster'
import { OverridePanel } from '../components/hitl/override-panel'
import { FloorSelector } from '../components/ui/floor-selector'
import { SegmentedControl } from '../components/ui/segmented-control'
import { LifecycleBadge } from '../components/ui/lifecycle-badge'
import { Fallback2dView } from '../components/viewer/fallback-2d-view'
import { ViewerSourceToggle, type ViewerSource } from '../components/viewer/viewer-source-toggle'
import { WalkableCanvas } from '../components/viewer/walkable-canvas'
import { WebViewPreview } from '../components/viewer/webview-preview'
import { DrawingSpecInspector } from '../components/portal/drawing-spec-inspector'
import { useShowcaseAssets } from '../hooks/use-showcase-assets'
import { DEMO_SLUG } from '../data/demo-residence'
import { usePortalStore } from '../store/portal-store'
import { useSceneStore } from '../store/scene-store'
import type { CameraMode } from '../types/scene'

const STAGING_MODES: readonly { value: CameraMode; label: string }[] = [
  { value: 'ORBIT', label: 'Orbit' },
  { value: 'WALK', label: 'Walk' },
  { value: 'PLAN', label: 'Plan' },
]

export function HitlStagingPage() {
  const { slug = DEMO_SLUG } = useParams<{ slug: string }>()
  const project = usePortalStore((state) => state.projects.find((item) => item.slug === slug))
  const setLifecycle = usePortalStore((state) => state.setLifecycle)
  const cameraMode = useSceneStore((state) => state.cameraMode)
  const setCameraMode = useSceneStore((state) => state.setCameraMode)
  const [publishing, setPublishing] = useState(false)
  const [publishNote, setPublishNote] = useState<string | null>(null)
  const [contextLost, setContextLost] = useState(false)
  const [source, setSource] = useState<ViewerSource>('native')
  const [inspecting, setInspecting] = useState(false)
  const { walkableUrl, specUrl } = useShowcaseAssets()
  const showWebView = source === 'webview' && walkableUrl !== null

  const handlePublish = async () => {
    setPublishing(true)
    try {
      await projectsApi.publish(slug)
      setPublishNote('Published to the live API.')
    } catch {
      setPublishNote('Published in demo mode (backend not available).')
    }
    setLifecycle(slug, 'PUBLISHED')
    setPublishing(false)
  }

  return (
    <div className="fixed inset-0 bg-bone">
      {showWebView ? (
        <WebViewPreview src={walkableUrl} />
      ) : cameraMode === 'PLAN' || contextLost ? (
        <Fallback2dView />
      ) : (
        <WalkableCanvas onContextLost={() => setContextLost(true)} />
      )}

      <div className="glass pointer-events-auto absolute start-4 top-24 flex items-center gap-4 rounded-2xl px-5 py-3">
        <div>
          <p className="eyebrow">Staging</p>
          <p className="font-display text-xl font-light">{project?.name ?? slug}</p>
        </div>
        {project && <LifecycleBadge lifecycle={project.lifecycle} />}
      </div>

      <div className="glass absolute bottom-6 start-4 flex items-center gap-3 rounded-full px-3 py-1.5">
        <SegmentedControl label="Camera mode" options={STAGING_MODES} value={cameraMode} onChange={setCameraMode} />
        <FloorSelector onlyReady />
        {walkableUrl && <ViewerSourceToggle value={source} onChange={setSource} />}
        {specUrl && (
          <button type="button" onClick={() => setInspecting(true)} className="rounded-full border border-hairline px-3 py-1 text-xs font-medium hover:bg-ink hover:text-paper">
            Drawing spec
          </button>
        )}
      </div>
      {inspecting && specUrl && <DrawingSpecInspector url={specUrl} title={project?.name ?? slug} onClose={() => setInspecting(false)} />}

      <aside className="glass slide-in absolute inset-y-24 end-4 w-[22rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl">
        <div className="border-b border-hairline p-5">
          <AlignmentAdjuster />
        </div>
        <OverridePanel onPublish={() => void handlePublish()} publishing={publishing} />
      </aside>

      {publishNote && (
        <div className="glass slide-in absolute bottom-6 end-4 flex items-center gap-3 rounded-full px-5 py-3 text-sm">
          <span>{publishNote}</span>
          <Link to={`/showcase/${slug}`} className="flex items-center gap-1 font-medium text-brass">
            View showcase <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
    </div>
  )
}
