import { AnimatedHeading, type HeadingSegment } from '../components/ui/animated-heading'
import { BuildForm } from '../components/portal/build-form'
import { HeroRender } from '../components/portal/hero-render'
import { TowerFloorStack } from '../components/portal/tower-floor-stack'
import { useTowerStore } from '../store/tower-store'
import { useState } from 'react'

const HEADING: readonly (readonly HeadingSegment[])[] = [
  [{ text: 'Drop a' }, { text: 'drawing.', tone: 'text-azure' }],
  [{ text: 'Walk the' }, { text: '3D render.', tone: 'text-violet' }],
]

export function BuilderPortalPage() {
  const building = useTowerStore((state) => state.building)
  const status = useTowerStore((state) => state.status)
  const [selectedFloor, setSelectedFloor] = useState(1)

  const processing = building?.slots.some((slot) => slot.status === 'PROCESSING') ?? false

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-28 sm:px-8">
      <header className="grid items-center gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow rise flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            3D architectural showcases
          </p>
          <AnimatedHeading lines={HEADING} className="mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl" />
          <p className="rise mt-6 max-w-md text-lg leading-relaxed text-stone" style={{ '--i': 6 } as React.CSSProperties}>
            Upload a floor plan and StrataIQ builds a lit, walkable 3D model plus a standalone web showcase you can share.
          </p>
        </div>
        <HeroRender className="h-[26rem] w-full sm:h-[34rem]" />
      </header>

      <section className="mt-6">
        <BuildForm disabled={processing || status === 'loading' || status === 'error'} selectedFloor={selectedFloor} />
      </section>

      {building && (
        <section className="rise mt-6" style={{ '--i': 5 } as React.CSSProperties}>
          <TowerFloorStack selectedFloor={selectedFloor} onSelectFloor={setSelectedFloor} />
        </section>
      )}
    </div>
  )
}
