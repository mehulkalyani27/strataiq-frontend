import { useRef } from 'react'
import { Building } from './building'
import { AlertCircle, FolderOpen, Upload } from 'lucide-react'
import { MAX_MIB } from '../../engine/ifc/validate-file'

type Props = {
  dragging: boolean
  error?: string
  onOpen: (files: File[]) => void
}

export function FileDropzone({ dragging, error, onOpen }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <section className="dropzone" aria-labelledby="drop-title">
      <Building dragging={dragging} />
      <h1 id="drop-title">{dragging ? 'Release to open' : 'Open an IFC model'}</h1>
      <p className="hint">
        {dragging ? 'Drop one .ifc file anywhere' : <>Drag and drop your .ifc file here <span>·</span> {MAX_MIB} MiB max</>}
      </p>
      {error && !dragging && <p className="error" role="alert"><AlertCircle size={17} />{error}</p>}
      <input ref={input} hidden type="file" accept=".ifc" onChange={event => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (files.length) onOpen(files)
      }} />
      <div className="actions">
        <button className="btn primary" onClick={() => input.current?.click()}>
          {dragging ? <Upload /> : <FolderOpen />} Browse files
        </button>
      </div>
    </section>
  )
}
