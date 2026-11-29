import { PipelineStatus } from '../components/portal/pipeline-status'
import { UploadDropzone } from '../components/portal/upload-dropzone'

export function BuilderPortalPage() {
  return (
    <section className="mx-auto max-w-3xl space-y-6 p-6">
      <UploadDropzone />
      <PipelineStatus stage="QUEUED" />
    </section>
  )
}
