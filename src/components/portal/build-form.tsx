import { useEffect, useMemo, useRef, useState } from 'react'
import { useTowerStore } from '../../store/tower-store'
import { ErrorPanel } from '../ui/error-panel'
import { ConfigPanel, VIBES, type BuildConfig } from './config-panel'
import { DrawingDropzone } from './drawing-dropzone'

const MAX_FLOORS = 200
const MIN_FLOOR_HEIGHT_M = 2
const MAX_FLOOR_HEIGHT_M = 10

const INITIAL: BuildConfig = {
  towerName: '',
  totalFloors: '12',
  floorHeight: '3.0',
  buildingCode: 'A',
  buildingLabel: '',
  scope: 'SINGLE_FLOOR',
  floorStart: '1',
  floorEnd: '1',
  vibe: VIBES[0],
  overallLength: '',
}

function validate(config: BuildConfig, creating: boolean, floors: number, file: File | null): string[] {
  const problems: string[] = []
  if (!file) problems.push('Add a drawing first.')
  if (creating) {
    if (!config.towerName.trim()) problems.push('Give the tower a name.')
    if (!(floors >= 1 && floors <= MAX_FLOORS)) problems.push(`Total floors must be between 1 and ${MAX_FLOORS}.`)
    const height = Number(config.floorHeight)
    if (!(height >= MIN_FLOOR_HEIGHT_M && height <= MAX_FLOOR_HEIGHT_M)) problems.push(`Floor height must be ${MIN_FLOOR_HEIGHT_M}–${MAX_FLOOR_HEIGHT_M} m.`)
    if (!config.buildingCode) problems.push('Enter a building code, for example A.')
  }
  const start = Number(config.floorStart)
  const end = config.scope === 'SINGLE_FLOOR' ? start : Number(config.floorEnd)
  if (!(start >= 1 && start <= floors)) problems.push(`Floor must be between 1 and ${floors}.`)
  else if (config.scope === 'TYPICAL_FLOOR_RANGE' && !(end >= start && end <= floors)) problems.push(`"To floor" must be from ${start} to ${floors}.`)
  return problems
}

/** Drawing on the left, project configuration on the right; one submit creates the tower if needed, then uploads. */
export function BuildForm({ disabled, selectedFloor }: { disabled: boolean; selectedFloor: number }) {
  const building = useTowerStore((state) => state.building)
  const busy = useTowerStore((state) => state.busy)
  const error = useTowerStore((state) => state.error)
  const errorAnchor = useRef<HTMLDivElement>(null)
  const createTower = useTowerStore((state) => state.createTower)
  const uploadFloor = useTowerStore((state) => state.uploadFloor)
  const [file, setFile] = useState<File | null>(null)
  const [draft, setDraft] = useState<BuildConfig>(INITIAL)
  const [startNew, setStartNew] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)

  const chooseFile = (chosen: File | null) => {
    setFile(chosen)
    if (chosen) setConfigOpen(true)
  }

  useEffect(() => {
    setDraft((current) => ({ ...current, floorStart: String(selectedFloor), floorEnd: String(Math.max(selectedFloor, Number(current.floorEnd) || selectedFloor)) }))
  }, [selectedFloor])

  const creating = !building || startNew
  const config: BuildConfig = useMemo(
    () =>
      creating
        ? draft
        : {
            ...draft,
            towerName: building.tower.name,
            totalFloors: String(building.tower.total_floors),
            floorHeight: String(building.tower.default_floor_height_m),
            buildingCode: building.tower.unit_prefix,
          },
    [creating, draft, building],
  )
  const floors = Number(config.totalFloors)
  const problems = useMemo(() => validate(config, creating, floors, file), [config, creating, floors, file])

  const submit = async () => {
    if (!file) return
    if (creating) {
      await createTower({
        name: config.towerName.trim(),
        total_floors: floors,
        default_floor_height_m: Number(config.floorHeight),
        unit_prefix: config.buildingCode,
      })
      if (useTowerStore.getState().error || !useTowerStore.getState().building) return
      setStartNew(false)
    }
    const start = Number(config.floorStart)
    const length = Number(config.overallLength)
    await uploadFloor({
      file,
      scope: config.scope,
      floorStart: start,
      floorEnd: config.scope === 'SINGLE_FLOOR' ? start : Number(config.floorEnd),
      label: config.buildingLabel.trim(),
      designVibe: config.vibe,
      overallLengthM: length > 0 ? length : null,
    })
    if (!useTowerStore.getState().error) setFile(null)
  }

  useEffect(() => {
    if (error) errorAnchor.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [error])

  const locked = disabled || busy
  return (
    <>
    <div className={`grid items-stretch gap-6 ${configOpen ? 'lg:grid-cols-2' : 'mx-auto max-w-2xl'}`}>
      <div className="rise" style={{ '--i': 3 } as React.CSSProperties}>
        <DrawingDropzone file={file} onFile={chooseFile} disabled={locked} configOpen={configOpen} onToggleConfig={() => setConfigOpen((open) => !open)} />
      </div>
      {configOpen && (
        <ConfigPanel
          config={config}
          onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
          towerLocked={!creating}
          hasTower={Boolean(building)}
          onToggleNewTower={setStartNew}
          problems={problems}
          canSubmit={problems.length === 0 && !locked}
          busy={busy}
          onSubmit={() => void submit()}
          onClose={() => setConfigOpen(false)}
        />
      )}
    </div>
    <div ref={errorAnchor} role="alert" className={error ? 'mx-auto mt-6 max-w-2xl' : ''}>
      {error && <ErrorPanel title="Could not build the showcase" error={error} />}
    </div>
    </>
  )
}
