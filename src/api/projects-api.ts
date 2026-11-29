import { projectSchema } from '../types/contracts'
import { requestJson } from './http-client'

export const projectsApi = {
  publish: (slug: string) =>
    requestJson(`/projects/${encodeURIComponent(slug)}/publish`, projectSchema, { method: 'POST' }),
}
