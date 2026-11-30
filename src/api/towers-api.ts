import { buildingManifestSchema, showcaseAcceptedSchema, templateManifestSchema, type TemplateManifest } from '../types/contracts'
import { cdnUrl } from '../lib/bundle-assets'
import { TemplateManifestError } from './api-error'
import { fetchJson, requestForm, requestJson } from './http-client'

export const towersApi = {
  /** The whole one-step flow: the file is the only input; building, storeys and units are read from it. */
  createShowcase: (file: File) => {
    const form = new FormData()
    form.set('file', file)
    return requestForm('/showcases', form, showcaseAcceptedSchema)
  },
  getBuilding: (towerId: string, signal?: AbortSignal) =>
    requestJson(`/towers/${encodeURIComponent(towerId)}`, buildingManifestSchema, { signal }),
  fetchTemplateManifest: async (manifestPath: string): Promise<TemplateManifest> => {
    const url = cdnUrl(manifestPath)
    try {
      return await fetchJson(url, templateManifestSchema)
    } catch (error) {
      throw new TemplateManifestError(url, error)
    }
  },
}
