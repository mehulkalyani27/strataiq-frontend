export const ACCEPTED_DRAWING_EXTENSIONS = ['.dxf', '.dwg', '.ifc', '.fbx'] as const

export function UploadDropzone() {
  return (
    <label className="block rounded border border-dashed border-slate-600 p-8 text-center">
      <span>Upload {ACCEPTED_DRAWING_EXTENSIONS.join(', ')}</span>
      <input type="file" accept={ACCEPTED_DRAWING_EXTENSIONS.join(',')} className="hidden" />
    </label>
  )
}
