import { useEffect, useState } from 'react'
import { NavigationDock } from '../components/showcase/navigation-dock'
import { QtoScheduleButton } from '../components/showcase/qto-drawer'
import { ResidenceDrawer } from '../components/showcase/residence-drawer'
import { TitlePlaque } from '../components/showcase/title-plaque'
import { TowerGate } from '../components/layout/tower-gate'
import { FloorplateView } from '../components/viewer/floorplate-view'
import { SceneViewer } from '../components/viewer/scene-viewer'
import { ViewerSourceToggle, type ViewerSource } from '../components/viewer/viewer-source-toggle'
import { WebViewPreview } from '../components/viewer/webview-preview'
import { useShowcaseAssets } from '../hooks/use-showcase-assets'
import { useSceneStore } from '../store/scene-store'
import { useTowerStore } from '../store/tower-store'

function Showcase() {
  const towerName = useTowerStore((state) => state.building?.tower.name ?? '')
  const cameraMode = useSceneStore((state) => state.cameraMode)
  const setCameraMode = useSceneStore((state) => state.setCameraMode)
  const [source, setSource] = useState<ViewerSource>('native')
  const { walkableUrl } = useShowcaseAssets()
  const showWebView = source === 'webview' && walkableUrl !== null

  useEffect(() => {
    setCameraMode('ORBIT')
  }, [setCameraMode])

  return (
    <div className="fixed inset-0 bg-bone">
      {showWebView ? <WebViewPreview src={walkableUrl} /> : cameraMode === 'PLAN' ? <FloorplateView /> : <SceneViewer />}
      {!showWebView && (
        <>
          <TitlePlaque name={towerName} />
          <ResidenceDrawer />
          <NavigationDock />
          <div className="absolute bottom-20 start-4">
            <QtoScheduleButton />
          </div>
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

export function ShowcasePage() {
  return (
    <TowerGate>
      <Showcase />
    </TowerGate>
  )
}
