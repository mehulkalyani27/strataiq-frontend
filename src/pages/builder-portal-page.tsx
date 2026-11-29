import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedHeading } from '../components/ui/animated-heading'
import { BuildForm } from '../components/portal/build-form'
import { HeroRender } from '../components/portal/hero-render'
import { PipelineStatus } from '../components/portal/pipeline-status'
import { TowerFloorStack } from '../components/portal/tower-floor-stack'
import { usePortalStore } from '../store/portal-store'
import { useTowerStore } from '../store/tower-store'

const HEADING = [
  { text: 'Drop a drawing.' },
  { text: 'Walk the 3D render.', aurora: true },
] as const

export function BuilderPortalPage() {
  const jobStage = usePortalStore((state) => state.jobStage)
  const jobLabel = usePortalStore((state) => state.jobLabel)
  const building = useTowerStore((state) => state.building)
  const status = useTowerStore((state) => state.status)
  const [selectedFloor, setSelectedFloor] = useState(1)

  const pipelineBusy = jobStage !== null && jobStage !== 'READY' && jobStage !== 'FAILED'

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-28 sm:px-8">
      <header className="grid items-center gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow rise flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-azure to-magenta" />
            3D architectural showcases
          </p>
          <AnimatedHeading lines={HEADING} className="mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl" />
          <p className="rise mt-6 max-w-md text-lg leading-relaxed text-stone" style={{ '--i': 6 } as React.CSSProperties}>
            Upload a floor plan and StrataIQ builds a lit, walkable 3D model plus a standalone web showcase you can share.
          </p>
          <ul className="rise mt-8 flex flex-wrap gap-2" style={{ '--i': 8 } as React.CSSProperties}>
            {['DXF / DWG in', 'AI-designed interiors', 'Cycles-baked lighting', 'Walkable WebView out'].map((item) => (
              <li key={item} className="eyebrow rounded-full border border-ink/10 bg-white px-3 py-1.5">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <HeroRender className="h-[26rem] w-full sm:h-[34rem]" />
      </header>

      <section className="mt-6">
        <BuildForm disabled={pipelineBusy || status === 'loading' || status === 'error'} selectedFloor={selectedFloor} />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="glass rise rounded-3xl p-6 sm:p-8" style={{ '--i': 5 } as React.CSSProperties}>
          <p className="eyebrow">Studio pipeline</p>
          <h3 className="mt-1 font-display text-2xl font-semibold tracking-tight">{jobLabel ?? 'Awaiting a drawing'}</h3>
          <div className="mt-6">
            <PipelineStatus stage={jobStage} />
          </div>
          {jobStage === 'READY' && building && (
            <Link to={`/showcase/${building.tower.id}`} className="btn-aurora mt-6 inline-flex rounded-full px-5 py-2.5 text-sm font-medium">
              Walk it now →
            </Link>
          )}
        </div>
        <div className="rise" style={{ '--i': 6 } as React.CSSProperties}>
          <TowerFloorStack selectedFloor={selectedFloor} onSelectFloor={setSelectedFloor} />
        </div>
      </section>
    </div>
  )
}
