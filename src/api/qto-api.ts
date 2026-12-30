import { qtoScheduleSchema } from '../types/contracts'
import { requestJson } from './http-client'

export const qtoApi = {
  getProjectQto: (slug: string, signal?: AbortSignal) =>
    requestJson(`/projects/${encodeURIComponent(slug)}/qto`, qtoScheduleSchema, { signal }),
}
