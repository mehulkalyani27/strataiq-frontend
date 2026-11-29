import { projectSchema } from '../types/contracts'
import { requestJson } from './http-client'

export const projectsApi = {
  getBySlug: (slug: string, signal?: AbortSignal) =>
    requestJson(`/projects/${encodeURIComponent(slug)}`, projectSchema, { signal }),
  publish: (slug: string) =>
    requestJson(`/projects/${encodeURIComponent(slug)}/publish`, projectSchema, { method: 'POST' }),
}
