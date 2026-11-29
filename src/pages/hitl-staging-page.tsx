import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { projectsApi } from '../api/projects-api'
import { AlignmentAdjuster } from '../components/hitl/alignment-adjuster'
import { OverridePanel } from '../components/hitl/override-panel'
import { TowerGate } from '../components/layout/tower-gate'
import { FloorSelector } from '../components/ui/floor-selector'
import { ErrorPanel } from '../components/ui/error-panel'
import { SegmentedControl } from '../components/ui/segmented-control'
import { LifecycleBadge } from '../components/ui/lifecycle-badge'
import { FloorplateView } from '../components/viewer/floorplate-view'
import { SceneViewer } from '../components/viewer/scene-viewer'
import { ViewerSourceToggle, type ViewerSource } from '../components/viewer/viewer-source-toggle'
import { WebViewPreview } from '../components/viewer/webview-preview'
import { DrawingSpecInspector } from '../components/portal/drawing-spec-inspector'
import { useShowcaseAssets } from '../hooks/use-showcase-assets'
import { useSceneStore } from '../store/scene-store'
import { useTowerStore } from '../store/tower-store'
import type { ProjectLifecycle } from '../types/contracts'
import type { CameraMode } from '../types/scene'

const STAGING_MODES: readonly { value: CameraMode; label: string }[] = [
  { value: 'ORBIT', label: 'Orbit' },
  { value: 'WALK', label: 'Walk' },
  { value: 'PLAN', label: 'Plan' },
]

function StagingWorkbench({ slug }: { slug: string }) {
  const towerName = useTowerStore((state) => state.building?.tower.name ?? slug)
  const cameraMode = useSceneStore((state) => state.cameraMode)
  const setCameraMode = useSceneStore((state) => state.setCameraMode)
  const [publishing, setPublishing] = useState(false)
  const [published, setPublished] = useState<ProjectLifecycle | null>(null)
  const [publishError, setPublishError] = useState<unknown>(null)
  const [source, setSource] = useState<ViewerSource>('native')
  const [inspecting, setInspecting] = useState(false)
  const { walkableUrl, specUrl } = useShowcaseAssets()
  const showWebView = source === 'webview' && walkableUrl !== null

  const handlePublish = async () => {
    setPublishing(true)
    setPublishError(null)
    try {
      setPublished((await projectsApi.publish(slug)).lifecycle)
    } catch (error) {
      setPublishError(error)
    }
    setPublishing(false)
  }

  return (
    <div className="fixed inset-0 bg-bone">
      {showWebView ? <WebViewPreview src={walkableUrl} /> : cameraMode === 'PLAN' ? <FloorplateView /> : <SceneViewer />}

      <div className="glass pointer-events-auto absolute start-4 top-24 flex items-center gap-4 rounded-2xl px-5 py-3">
        <div>
          <p className="eyebrow">Staging</p>
          <p className="font-display text-xl font-light">{towerName}</p>
        </div>
        {published && <LifecycleBadge lifecycle={published} />}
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
      {inspecting && specUrl && <DrawingSpecInspector url={specUrl} title={towerName} onClose={() => setInspecting(false)} />}

      <aside className="glass slide-in absolute inset-y-24 end-4 w-[22rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl">
        <div className="border-b border-hairline p-5">
          <AlignmentAdjuster />
        </div>
        <OverridePanel onPublish={() => void handlePublish()} publishing={publishing} />
      </aside>

      {publishError !== null && (
        <ErrorPanel title="Publish failed" error={publishError} className="slide-in absolute bottom-6 end-[24rem] w-[26rem] max-w-[calc(100vw-26rem)]" />
      )}
      {published && (
        <div className="glass slide-in absolute bottom-6 end-4 flex items-center gap-3 rounded-full px-5 py-3 text-sm">
          <span>Published ({published}).</span>
          <Link to={`/showcase/${slug}`} className="flex items-center gap-1 font-medium text-accent">
            View showcase <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
    </div>
  )
}

export function HitlStagingPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  return (
    <TowerGate>
      <StagingWorkbench slug={slug} />
    </TowerGate>
  )
}
