import { FileUp, SlidersHorizontal, X } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'

export const ACCEPTED_DRAWING_EXTENSIONS = ['.dxf', '.dwg'] as const

interface DrawingDropzoneProps {
  file: File | null
  onFile: (file: File | null) => void
  disabled?: boolean
  configOpen: boolean
  onToggleConfig: () => void
}

function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase()
  return ACCEPTED_DRAWING_EXTENSIONS.some((extension) => name.endsWith(extension))
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function DrawingDropzone({ file, onFile, disabled = false, configOpen, onToggleConfig }: DrawingDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const accept = (candidate: File | undefined) => {
    if (!candidate) return
    if (isAcceptedFile(candidate)) {
      setError(null)
      onFile(candidate)
    } else {
      setError(`"${candidate.name}" is not supported. Use ${ACCEPTED_DRAWING_EXTENSIONS.join(' or ')}.`)
    }
  }
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (!disabled) accept(event.dataTransfer.files[0])
  }

  return (
    <div className="glass flex h-full flex-col rounded-3xl p-6 sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-azure">Drawing</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">Add your architectural drawing</h2>
        </div>
        <button
          type="button"
          onClick={onToggleConfig}
          aria-expanded={configOpen}
          aria-controls="project-configuration"
          className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
            configOpen ? 'border-cyan bg-cyan text-white' : 'border-ink/15 text-ink hover:border-cyan hover:text-cyan'
          }`}
        >
          <SlidersHorizontal size={16} /> Configure
        </button>
      </div>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Drop a drawing here or press Enter to choose a file"
        onKeyDown={(event) => event.key === 'Enter' && !disabled && inputRef.current?.click()}
        className={`blueprint-grid mt-5 flex min-h-72 flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-500 ${
          dragging ? 'scale-[1.01] border-azure bg-azure/5 shadow-[0_0_0_6px_rgb(47_107_255/0.08)]' : 'border-azure/30 hover:border-azure'
        } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-azure text-white shadow-[0_16px_36px_-14px_rgb(47_107_255/0.8)]">
          <FileUp size={28} strokeWidth={1.5} />
        </span>
        {file ? (
          <>
            <p className="mt-5 max-w-full truncate font-display text-xl font-semibold">{file.name}</p>
            <p className="eyebrow mt-2">{formatBytes(file.size)} · ready to build</p>
          </>
        ) : (
          <>
            <p className="mt-5 font-display text-xl font-semibold">Drag &amp; drop a drawing</p>
            <p className="mt-1 text-sm text-stone">or click to browse your files</p>
            <p className="eyebrow mt-4">{ACCEPTED_DRAWING_EXTENSIONS.join('   ·   ')}</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_DRAWING_EXTENSIONS.join(',')}
          className="hidden"
          onChange={(event) => {
            accept(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      {file && (
        <button type="button" onClick={() => onFile(null)} className="mt-3 inline-flex items-center gap-1 self-start text-sm text-stone hover:text-terracotta">
          <X size={14} /> Remove file
        </button>
      )}
      {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
    </div>
  )
}
