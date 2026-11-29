import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { BrokerCard } from '../components/showcase/broker-card'
import { NavigationDock } from '../components/showcase/navigation-dock'
import { ResidenceDrawer } from '../components/showcase/residence-drawer'
import { TitlePlaque } from '../components/showcase/title-plaque'
import { Fallback2dView } from '../components/viewer/fallback-2d-view'
import { WalkableCanvas } from '../components/viewer/walkable-canvas'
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

  useEffect(() => {
    setCameraMode('ORBIT')
  }, [setCameraMode])

  return (
    <div className="fixed inset-0 bg-bone">
      {cameraMode === 'PLAN' || contextLost ? <Fallback2dView /> : <WalkableCanvas onContextLost={() => setContextLost(true)} />}
      <TitlePlaque name={project?.name ?? slug} tower={project?.tower ?? ''} />
      <ResidenceDrawer broker={broker} projectName={project?.name ?? slug} />
      {broker && <BrokerCard broker={broker} />}
      <NavigationDock />
    </div>
  )
}
