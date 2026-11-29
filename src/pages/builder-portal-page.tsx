import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KpiStrip } from '../components/portal/kpi-strip'
import { PipelineStatus } from '../components/portal/pipeline-status'
import { TowerFloorStack } from '../components/portal/tower-floor-stack'
import { UploadDropzone } from '../components/portal/upload-dropzone'
import { useListings } from '../hooks/use-listings'
import { usePortalStore } from '../store/portal-store'
import { useTowerStore } from '../store/tower-store'

export function BuilderPortalPage() {
  const jobStage = usePortalStore((state) => state.jobStage)
  const jobLabel = usePortalStore((state) => state.jobLabel)
  const building = useTowerStore((state) => state.building)
  const busy = useTowerStore((state) => state.busy)
  const uploadFloor = useTowerStore((state) => state.uploadFloor)
  const units = useTowerStore((state) => state.units)
  const listings = useListings()
  const [selectedFloor, setSelectedFloor] = useState(1)

  const totalFloors = building?.tower.total_floors ?? 1
  const builtFloors = building?.slots.filter((slot) => slot.status === 'READY').length ?? 0
  const pipelineBusy = jobStage !== null && jobStage !== 'READY' && jobStage !== 'FAILED'

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-32 sm:px-8">
      <header className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="rise">
          <p className="eyebrow">Atelier Portal</p>
          <h1 className="mt-4 font-display text-5xl font-light leading-[1.02] tracking-tight sm:text-7xl">
            One floor in.
            <br />
            <em className="font-light italic text-brass">Walk</em> it today.
          </h1>
        </div>
        <p className="rise max-w-md text-lg leading-relaxed text-stone" style={{ '--i': 2 } as React.CSSProperties}>
          Upload a single floor plan and walk it straight away. Add typical floors, the penthouse and the lobby whenever
          they are ready; each one lands at its true height without touching the others.
        </p>
      </header>

      <section className="mt-14">
        <KpiStrip
          items={[
            { label: 'Floors playable', value: `${builtFloors}/${totalFloors}`, note: building?.tower.name ?? '' },
            { label: 'Tower height', value: `${(building?.total_height_m ?? 0).toFixed(0)} m`, note: 'From per-floor heights' },
            { label: 'Units in manifest', value: String(listings.length), note: 'One record per unit' },
            { label: 'Inventory records', value: String(units.length), note: 'From the inventory API' },
          ]}
        />
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-6">
          <div className="rise" style={{ '--i': 3 } as React.CSSProperties}>
            <UploadDropzone
              key={selectedFloor}
              totalFloors={totalFloors}
              defaultFloor={selectedFloor}
              disabled={pipelineBusy || busy || !building}
              onSubmit={(form) => void uploadFloor(form)}
            />
          </div>
          <div className="glass rise rounded-3xl p-6" style={{ '--i': 4 } as React.CSSProperties}>
            <p className="eyebrow">Studio pipeline</p>
            <h3 className="mt-1 font-display text-2xl font-light">{jobLabel ?? 'Awaiting a drawing'}</h3>
            <div className="mt-6">
              <PipelineStatus stage={jobStage} />
            </div>
            {jobStage === 'READY' && (
              <Link to={`/showcase/${building?.tower.id}`} className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-brass">
                Walk it now →
              </Link>
            )}
          </div>
        </div>
        <div className="rise" style={{ '--i': 3 } as React.CSSProperties}>
          <TowerFloorStack selectedFloor={selectedFloor} onSelectFloor={setSelectedFloor} />
        </div>
      </section>
    </div>
  )
}
