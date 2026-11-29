import { FileUp, Sparkles } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { Button } from '../ui/button'

export const ACCEPTED_DRAWING_EXTENSIONS = ['.dxf', '.dwg', '.ifc', '.fbx'] as const

interface UploadDropzoneProps {
  onSubmit: (label: string) => void
  onLoadDemo: () => void
  disabled: boolean
}

function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase()
  return ACCEPTED_DRAWING_EXTENSIONS.some((extension) => name.endsWith(extension))
}

export function UploadDropzone({ onSubmit, onLoadDemo, disabled }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tower, setTower] = useState('')
  const [floors, setFloors] = useState('')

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
        className={`blueprint-grid flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center transition-all duration-500 ${
          dragging ? 'scale-[1.01] border-brass bg-brass/10' : 'border-ink/25 hover:border-brass'
        }`}
      >
        <FileUp className="text-brass" size={30} strokeWidth={1.25} />
        <p className="mt-4 font-display text-2xl font-light">{file ? file.name : 'Drop your drawings here'}</p>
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

      <div className="mt-5 grid grid-cols-2 gap-4">
        <label className="block">
          <span className="eyebrow">Tower</span>
          <input
            value={tower}
            onChange={(event) => setTower(event.target.value)}
            placeholder="Tower A"
            className="mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none transition-colors focus:border-brass"
          />
        </label>
        <label className="block">
          <span className="eyebrow">Floors</span>
          <input
            value={floors}
            onChange={(event) => setFloors(event.target.value.replace(/\D/g, ''))}
            placeholder="32"
            inputMode="numeric"
            className="numeric mt-1 w-full border-b border-ink/25 bg-transparent py-2 outline-none transition-colors focus:border-brass"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button disabled={!file || disabled} onClick={() => file && onSubmit(`${tower || 'Tower'} — ${file.name}`)}>
          Send to Studio
        </Button>
        <Button variant="secondary" disabled={disabled} onClick={onLoadDemo}>
          <Sparkles size={15} /> Load Demo Residence
        </Button>
      </div>
    </div>
  )
}
