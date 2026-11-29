import { z } from 'zod'
import { unitSchema } from '../types/contracts'
import { requestJson } from './http-client'

export const inventoryApi = {
  listUnits: (projectId: string, signal?: AbortSignal) =>
    requestJson(`/inventory/${encodeURIComponent(projectId)}/units`, z.array(unitSchema), {
      signal,
    }),
}
