import { create } from 'zustand'
import { ApiError } from '../api/api-error'
import { qtoApi } from '../api/qto-api'
import type { QtoSchedule } from '../types/contracts'

export type QtoStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error'

interface QtoState {
  status: QtoStatus
  projectId: string | null
  schedule: QtoSchedule | null
  error: Error | null
}

interface QtoActions {
  load: (projectId: string) => Promise<void>
}

export const useQtoStore = create<QtoState & QtoActions>((set, get) => ({
  status: 'idle',
  projectId: null,
  schedule: null,
  error: null,

  load: async (projectId) => {
    const { status, projectId: current } = get()
    if (current === projectId && (status === 'loading' || status === 'ready' || status === 'missing')) return
    set({ status: 'loading', projectId, schedule: null, error: null })
    try {
      const schedule = await qtoApi.getProjectQto(projectId)
      if (get().projectId === projectId) set({ status: 'ready', schedule })
    } catch (error) {
      if (get().projectId !== projectId) return
      if (error instanceof ApiError && error.status === 404) set({ status: 'missing' })
      else set({ status: 'error', error: error instanceof Error ? error : new Error(String(error)) })
    }
  },
}))
