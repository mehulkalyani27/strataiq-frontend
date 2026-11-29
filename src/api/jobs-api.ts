import { pipelineJobSchema } from '../types/contracts'
import { requestJson } from './http-client'

export const jobsApi = {
  getById: (jobId: string, signal?: AbortSignal) =>
    requestJson(`/jobs/${encodeURIComponent(jobId)}`, pipelineJobSchema, { signal }),
}
