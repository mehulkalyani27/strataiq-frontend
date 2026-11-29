import { useParams } from 'react-router-dom'
import { projectsApi } from '../api/projects-api'
import { OverridePanel } from '../components/hitl/override-panel'
import { Button } from '../components/ui/button'
import { WalkableCanvas } from '../components/viewer/walkable-canvas'
import { selectNeedsAiApproval, useSceneStore } from '../store/scene-store'

export function HitlStagingPage() {
  const { slug } = useParams<{ slug: string }>()
  const needsAiApproval = useSceneStore(selectNeedsAiApproval)
  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <div className="flex-1">
        <WalkableCanvas />
      </div>
      <div className="flex flex-col">
        <OverridePanel />
        <Button className="m-4" disabled={!slug || needsAiApproval} onClick={() => slug && void projectsApi.publish(slug)}>
          Publish
        </Button>
      </div>
    </div>
  )
}
