import { FileUp, Sparkles } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import type { FloorUploadInput } from '../../api/towers-api'
import type { FloorScope } from '../../types/contracts'
import { Button } from '../ui/button'
import { SegmentedControl } from '../ui/segmented-control'

export const ACCEPTED_DRAWING_EXTENSIONS = ['.dxf', '.dwg', '.ifc', '.fbx'] as const

const SCOPE_OPTIONS: readonly { value: FloorScope; label: string }[] = [
  { value: 'SINGLE_FLOOR', label: 'Single floor' },
  { value: 'TYPICAL_FLOOR_RANGE', label: 'Typical range' },
  { value: 'FULL_BUILDING_3D', label: 'Full 3D' },
]
const VIBES = ['Warm modern', 'Calm minimal', 'Bold luxury', 'Family friendly'] as const

export type FloorUploadForm = Omit<FloorUploadInput, 'file'> & { file: File | null }

interface UploadDropzoneProps {
  totalFloors: number
  defaultFloor: number
  disabled: boolean
  onSubmit: (form: FloorUploadForm) => void
}

function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase()
  return ACCEPTED_DRAWING_EXTENSIONS.some((extension) => name.endsWith(extension))
}

export function UploadDropzone({ totalFloors, defaultFloor, disabled, onSubmit }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scope, setScope] = useState<FloorScope>('SINGLE_FLOOR')
  const [floorStart, setFloorStart] = useState(defaultFloor)
  const [floorEnd, setFloorEnd] = useState(defaultFloor)
  const [label, setLabel] = useState('')
  const [vibe, setVibe] = useState<string>(VIBES[0])
  const [overallLength, setOverallLength] = useState('')

  const acceptFile = (candidate: File | undefined) => {
    if (!candidate) return
    if (isAcceptedFile(candidate)) {
      setFile(candidate)
      setError(null)
    } else {
      setError(`Unsupported file. Use ${ACCEPTED_DRAWING_EXTENSIONS.join(', ')}.`)
    }
  }
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    acceptFile(event.dataTransfer.files[0])
  }

  const clamp = (value: number) => Math.min(Math.max(1, Math.round(value) || 1), totalFloors)
  const rangeInvalid = scope === 'TYPICAL_FLOOR_RANGE' && floorEnd < floorStart
  const submit = () => {
    const start = clamp(floorStart)
    const end = scope === 'TYPICAL_FLOOR_RANGE' ? clamp(floorEnd) : scope === 'FULL_BUILDING_3D' ? totalFloors : start
    const length = Number(overallLength)
    onSubmit({
      file,
      scope,
      floorStart: scope === 'FULL_BUILDING_3D' ? 1 : start,
      floorEnd: end,
      label: label.trim(),
      designVibe: vibe,
      overallLengthM: length > 0 ? length : null,
    })
  }

  return (
    <div className="glass rounded-3xl p-6 sm:p-8">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => event.key === 'Enter' && inputRef.current?.click()}
        className={`blueprint-grid flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-all duration-500 ${
          dragging ? 'scale-[1.01] border-brass bg-brass/10' : 'border-ink/25 hover:border-brass'
        }`}
      >
        <FileUp className="text-brass" size={28} strokeWidth={1.25} />
        <p className="mt-3 font-display text-2xl font-light">{file ? file.name : 'Drop a floor plan here'}</p>
        <p className="eyebrow mt-2">{ACCEPTED_DRAWING_EXTENSIONS.join('  ·  ')}</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_DRAWING_EXTENSIONS.join(',')}
          className="hidden"
          onChange={(event) => acceptFile(event.target.files?.[0])}
        />
      </div>
      {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}

      <div className="mt-5 space-y-4">
        <SegmentedControl label="Upload scope" options={SCOPE_OPTIONS} value={scope} onChange={setScope} />
        {scope === 'FULL_BUILDING_3D' ? (
          <p className="text-sm text-stone">3D files are sliced into storeys automatically. Storey slicing is not available yet, so use 2D floor plans for now.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="eyebrow">{scope === 'SINGLE_FLOOR' ? 'Floor' : 'From floor'}</span>
              <input
                type="number"
                min={1}
                max={totalFloors}
                value={floorStart}
                onChange={(event) => {
                  setFloorStart(Number(event.target.value))
                  if (scope === 'SINGLE_FLOOR') setFloorEnd(Number(event.target.value))
                }}
                className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none focus:border-brass"
              />
            </label>
            {scope === 'TYPICAL_FLOOR_RANGE' && (
              <label className="block">
                <span className="eyebrow">To floor</span>
                <input
                  type="number"
                  min={1}
                  max={totalFloors}
                  value={floorEnd}
                  onChange={(event) => setFloorEnd(Number(event.target.value))}
                  className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none focus:border-brass"
                />
              </label>
            )}
          </div>
        )}
        {rangeInvalid && <p className="text-sm text-terracotta">The last floor must be at or above the first.</p>}
        <label className="block">
          <span className="eyebrow">Label (optional)</span>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder={scope === 'TYPICAL_FLOOR_RANGE' ? 'Typical floor' : 'Penthouse'}
            className="mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none focus:border-brass"
          />
        </label>
        <div>
          <span className="eyebrow">Design vibe</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {VIBES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setVibe(option)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${vibe === option ? 'border-ink bg-ink text-paper' : 'border-hairline text-stone hover:border-ink hover:text-ink'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-stone hover:text-ink">My drawing has no units</summary>
          <label className="mt-2 block">
            <span className="eyebrow">Overall building length (m)</span>
            <input
              inputMode="decimal"
              value={overallLength}
              onChange={(event) => setOverallLength(event.target.value.replace(/[^\d.]/g, ''))}
              placeholder="27"
              className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none focus:border-brass"
            />
          </label>
        </details>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button disabled={disabled || rangeInvalid || scope === 'FULL_BUILDING_3D'} onClick={submit}>
          Add to tower
        </Button>
        <Button variant="secondary" disabled={disabled || rangeInvalid || scope === 'FULL_BUILDING_3D'} onClick={() => { setFile(null); submit() }}>
          <Sparkles size={15} /> Use demo floor
        </Button>
      </div>
    </div>
  )
}
