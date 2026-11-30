import { FileUp } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { ACCEPTED_EXTENSIONS } from '../../lib/source-format'

interface DrawingDropzoneProps {
  onFile: (file: File) => void
  disabled?: boolean
  compact?: boolean
}

/** One drop or one pick starts the whole pipeline; there is nothing to configure. */
export function DrawingDropzone({ onFile, disabled = false, compact = false }: DrawingDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const pick = (file: File | undefined) => {
    if (file && !disabled) onFile(file)
  }
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files[0])
  }

  return (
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
      aria-disabled={disabled}
      aria-label="Drop an IFC, DWG or DXF file here or press Enter to choose one"
      onKeyDown={(event) => event.key === 'Enter' && !disabled && inputRef.current?.click()}
      className={`blueprint-grid flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed bg-white text-center transition-all duration-500 ${
        compact ? 'min-h-36 px-6 py-6' : 'min-h-80 px-6 py-12'
      } ${dragging ? 'scale-[1.01] border-azure bg-azure/5 shadow-[0_0_0_6px_rgb(47_107_255/0.08)]' : 'border-azure/30 hover:border-azure'} ${
        disabled ? 'cursor-not-allowed opacity-60' : ''
      }`}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-azure text-white shadow-[0_16px_36px_-14px_rgb(47_107_255/0.8)]">
        <FileUp size={26} strokeWidth={1.5} />
      </span>
      <p className="mt-4 font-display text-xl font-semibold">{compact ? 'Drop another file' : 'Drop your building file'}</p>
      <p className="mt-1 text-sm text-stone">or click to browse · it builds automatically</p>
      <p className="eyebrow mt-4">{ACCEPTED_EXTENSIONS.join('   ·   ')}</p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(',')}
        className="hidden"
        onChange={(event) => {
          pick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </div>
  )
}
