import { AnimatedHeading, type HeadingSegment } from '../components/ui/animated-heading'
import { HeroRender } from '../components/portal/hero-render'
import { ShowcaseLauncher } from '../components/portal/showcase-launcher'

const HEADING: readonly (readonly HeadingSegment[])[] = [
  [{ text: 'Drop a' }, { text: 'model.', tone: 'text-azure' }],
  [{ text: 'Walk the' }, { text: 'building.', tone: 'text-violet' }],
]

export function BuilderPortalPage() {
  return (
    <div className="mx-auto max-w-6xl bg-white px-5 pb-24 pt-28 sm:px-8">
      <header className="grid items-center gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow rise flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            IFC · DWG · DXF to walkable 3D
          </p>
          <AnimatedHeading lines={HEADING} className="mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl" />
          <p className="rise mt-6 max-w-md text-lg leading-relaxed text-stone" style={{ '--i': 6 } as React.CSSProperties}>
            One file in, one tap out: StrataIQ reads the building, storeys and units straight from your ISO 16739-1 IFC model or
            DWG/DXF drawing and publishes a lit, walkable 3D website.
          </p>
        </div>
        <HeroRender className="h-[22rem] w-full sm:h-[30rem]" />
      </header>
      <section className="mt-6">
        <ShowcaseLauncher />
      </section>
    </div>
  )
}
