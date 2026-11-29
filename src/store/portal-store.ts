import { create } from 'zustand'
import type { PipelineStage } from '../types/contracts'

interface PortalState {
  jobStage: PipelineStage | null
  jobLabel: string | null
}

interface PortalActions {
  setJob: (stage: PipelineStage | null, label: string | null) => void
}

export const usePortalStore = create<PortalState & PortalActions>((set) => ({
  jobStage: null,
  jobLabel: null,
  setJob: (stage, label) => set({ jobStage: stage, jobLabel: label }),
}))
