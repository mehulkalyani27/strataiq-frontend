import { FileText, Footprints, Plus, Ruler } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTowerStore } from '../../store/tower-store'
import type { ManifestSlot } from '../../types/contracts'
import { useShowcaseAssets } from '../../hooks/use-showcase-assets'
import { Button } from '../ui/button'
import { ErrorPanel } from '../ui/error-panel'
import { DrawingSpecInspector } from './drawing-spec-inspector'

const STATUS_STYLE: Record<ManifestSlot['status'], string> = {
  READY: 'border-patina/60 bg-patina/10 text-patina',
  PROCESSING: 'border-brass/60 bg-brass/10 text-brass',
  FAILED: 'border-terracotta/60 bg-terracotta/10 text-terracotta',
  EMPTY: 'border-hairline text-stone/70',
}

interface TowerFloorStackProps {
  selectedFloor: number
  onSelectFloor: (floor: number) => void
}

function SpecButton({ floor, label }: { floor: number; label: string }) {
  const { specUrl } = useShowcaseAssets(floor)
  const [open, setOpen] = useState(false)
  if (!specUrl) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Drawing spec ${label}`} className="rounded-full p-1.5 text-stone hover:bg-ink hover:text-paper">
        <FileText size={14} />
      </button>
      {open && <DrawingSpecInspector url={specUrl} title={label} onClose={() => setOpen(false)} />}
    </>
  )
}

function NewTowerForm({ onDone }: { onDone: () => void }) {
  const createTower = useTowerStore((state) => state.createTower)
  const [name, setName] = useState('')
  const [floors, setFloors] = useState('12')
  const [height, setHeight] = useState('3.0')
  const valid = name.trim().length > 0 && Number(floors) >= 1 && Number(height) >= 2
  return (
    <form
      className="mb-4 grid grid-cols-[1fr_5rem_5rem_auto] items-end gap-3 rounded-2xl border border-hairline p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void createTower({ name: name.trim(), total_floors: Math.round(Number(floors)), default_floor_height_m: Number(height), unit_prefix: 'A' })
        onDone()
      }}
    >
      <label className="block">
        <span className="eyebrow">Tower name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full border-b border-ink/25 bg-transparent py-1 outline-none focus:border-brass" />
      </label>
      <label className="block">
        <span className="eyebrow">Floors</span>
        <input value={floors} onChange={(e) => setFloors(e.target.value.replace(/\D/g, ''))} className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-1 outline-none focus:border-brass" />
      </label>
      <label className="block">
        <span className="eyebrow">Floor ht (m)</span>
        <input value={height} onChange={(e) => setHeight(e.target.value.replace(/[^\d.]/g, ''))} className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-1 outline-none focus:border-brass" />
      </label>
      <Button type="submit" disabled={!valid}>Create</Button>
    </form>
  )
}

export function TowerFloorStack({ selectedFloor, onSelectFloor }: TowerFloorStackProps) {
  const building = useTowerStore((state) => state.building)
  const status = useTowerStore((state) => state.status)
  const ensureLoaded = useTowerStore((state) => state.ensureLoaded)
  const setActiveFloor = useTowerStore((state) => state.setActiveFloor)
  const error = useTowerStore((state) => state.error)
  const [creating, setCreating] = useState(false)
  if (status === 'error') {
    return <ErrorPanel title="Tower could not be loaded" error={error} onRetry={() => void ensureLoaded()} />
  }
  if (!building && status === 'no-tower') {
    return (
      <div className="glass rounded-3xl p-6 sm:p-8">
        <p className="eyebrow">No tower yet</p>
        <h2 className="mt-1 font-display text-3xl font-light">Create your first tower</h2>
        <div className="mt-5">
          <NewTowerForm onDone={() => undefined} />
        </div>
        {error && <ErrorPanel title="Could not create the tower" error={error} className="mt-4" />}
      </div>
    )
  }
  if (!building) return <div className="glass rounded-3xl p-6 text-stone">Loading the tower…</div>

  const built = building.slots.filter((slot) => slot.status === 'READY').length
  return (
    <div className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Tower</p>
          <h2 className="mt-1 font-display text-3xl font-light">{building.tower.name}</h2>
          <p className="numeric mt-1 text-xs text-stone">
            {built}/{building.tower.total_floors} floors playable · {building.total_height_m.toFixed(1)} m
          </p>
        </div>
        <Button variant="secondary" onClick={() => setCreating((value) => !value)}>
          <Plus size={14} /> New tower
        </Button>
      </div>
      {creating && <div className="mt-4"><NewTowerForm onDone={() => setCreating(false)} /></div>}
      {error && <ErrorPanel title="Tower request failed" error={error} className="mt-3" />}

      <ol className="mt-5 max-h-[26rem] space-y-1 overflow-y-auto pe-1">
        {[...building.slots].reverse().map((slot) => (
          <li
            key={slot.floor_number}
            className={`flex items-center gap-3 rounded-2xl border px-3 py-2 transition-colors ${
              slot.floor_number === selectedFloor ? 'border-brass bg-brass/5' : 'border-transparent hover:bg-ink/[0.03]'
            }`}
          >
            <button type="button" onClick={() => onSelectFloor(slot.floor_number)} className="min-w-0 flex-1 text-start">
              <span className="flex items-baseline gap-2">
                <span className="numeric w-7 text-sm">{slot.floor_number}</span>
                <span className="truncate text-sm">{slot.label}</span>
              </span>
              <span className="numeric ms-9 block text-[0.7rem] text-stone">
                z {slot.z_elevation_m.toFixed(1)} m · {slot.floor_height_m.toFixed(1)} m
                {slot.units.length > 0 && ` · ${slot.units[0]?.unit_code}–${slot.units[slot.units.length - 1]?.unit_code}`}
              </span>
              {slot.status === 'FAILED' && (
                <span className="ms-9 mt-1 block whitespace-pre-wrap break-words text-[0.7rem] text-terracotta">
                  {building.templates.find((template) => template.id === slot.template_id)?.error ?? 'The pipeline failed without a reported reason.'}
                </span>
              )}
            </button>
            <span className={`eyebrow rounded-full border px-2 py-0.5 ${STATUS_STYLE[slot.status]}`}>{slot.status}</span>
            {slot.status === 'READY' ? (
              <span className="flex gap-1">
                <SpecButton floor={slot.floor_number} label={slot.label} />
                <Link to={`/showcase/${building.tower.id}`} onClick={() => setActiveFloor(slot.floor_number)} aria-label={`Walk ${slot.label}`} className="rounded-full p-1.5 text-stone hover:bg-ink hover:text-paper">
                  <Footprints size={14} />
                </Link>
                <Link to={`/staging/${building.tower.id}`} onClick={() => setActiveFloor(slot.floor_number)} aria-label={`Align ${slot.label}`} className="rounded-full p-1.5 text-stone hover:bg-ink hover:text-paper">
                  <Ruler size={14} />
                </Link>
              </span>
            ) : (
              <button type="button" onClick={() => onSelectFloor(slot.floor_number)} className="rounded-full p-1.5 text-stone hover:bg-ink hover:text-paper" aria-label={`Add ${slot.label}`}>
                <Plus size={14} />
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
