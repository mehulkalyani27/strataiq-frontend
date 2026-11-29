import { projectsApi } from '../api/projects-api'
import { useAsyncResource } from './use-async-resource'

export function useProject(slug: string) {
  return useAsyncResource((signal) => projectsApi.getBySlug(slug, signal), [slug])
}
