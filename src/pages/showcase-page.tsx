import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { BrokerCard } from '../components/showcase/broker-card'
import { NavigationDock } from '../components/showcase/navigation-dock'
import { ResidenceDrawer } from '../components/showcase/residence-drawer'
import { TitlePlaque } from '../components/showcase/title-plaque'
import { Fallback2dView } from '../components/viewer/fallback-2d-view'
import { ViewerSourceToggle, type ViewerSource } from '../components/viewer/viewer-source-toggle'
import { WalkableCanvas } from '../components/viewer/walkable-canvas'
import { WebViewPreview } from '../components/viewer/webview-preview'
import { useShowcaseAssets } from '../hooks/use-showcase-assets'
import { DEMO_BROKERS, DEMO_SLUG } from '../data/demo-residence'
import { usePortalStore } from '../store/portal-store'
import { useSceneStore } from '../store/scene-store'
import type { BrokerProfile } from '../types/showcase'

const BROKER_QUERY_PARAM = 'broker'

function resolveBroker(brokerId: string | null): BrokerProfile | null {
  if (!brokerId) return null
  return DEMO_BROKERS[brokerId] ?? { id: brokerId, agency: 'Independent Advisor', advisor: brokerId, whatsapp: '971500000000' }
}

export function ShowcasePage() {
  const { slug = DEMO_SLUG } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const broker = resolveBroker(searchParams.get(BROKER_QUERY_PARAM))
  const project = usePortalStore((state) => state.projects.find((item) => item.slug === slug))
  const cameraMode = useSceneStore((state) => state.cameraMode)
  const setCameraMode = useSceneStore((state) => state.setCameraMode)
  const [contextLost, setContextLost] = useState(false)
  const [source, setSource] = useState<ViewerSource>('native')
  const { walkableUrl } = useShowcaseAssets()
  const showWebView = source === 'webview' && walkableUrl !== null

  useEffect(() => {
    setCameraMode('ORBIT')
  }, [setCameraMode])

  return (
    <div className="fixed inset-0 bg-bone">
      {showWebView ? (
        <WebViewPreview src={walkableUrl} />
      ) : cameraMode === 'PLAN' || contextLost ? (
        <Fallback2dView />
      ) : (
        <WalkableCanvas onContextLost={() => setContextLost(true)} />
      )}
      {!showWebView && (
        <>
          <TitlePlaque name={project?.name ?? slug} tower={project?.tower ?? ''} />
          <ResidenceDrawer broker={broker} projectName={project?.name ?? slug} />
          {broker && <BrokerCard broker={broker} />}
          <NavigationDock />
        </>
      )}
      {walkableUrl && (
        <div className="glass absolute bottom-6 start-4 rounded-full px-2 py-1">
          <ViewerSourceToggle value={source} onChange={setSource} />
        </div>
      )}
    </div>
  )
}
