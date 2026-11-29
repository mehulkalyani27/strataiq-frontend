import { create } from 'zustand'
import { DEMO_PROJECTS } from '../data/demo-residence'
import type { PipelineStage, ProjectLifecycle } from '../types/contracts'
import type { ProjectCard } from '../types/showcase'

const PIPELINE_SEQUENCE: readonly PipelineStage[] = ['PARSING', 'RECONSTRUCTING', 'BAKING', 'COMPRESSING', 'READY']
const STAGE_DURATION_MS = 1400

interface PortalState {
  projects: ProjectCard[]
  jobStage: PipelineStage | null
  jobLabel: string | null
}

interface PortalActions {
  runDemoPipeline: (label: string) => void
  setJob: (stage: PipelineStage | null, label: string | null) => void
  setLifecycle: (slug: string, lifecycle: ProjectLifecycle) => void
}

let pipelineTimers: ReturnType<typeof setTimeout>[] = []

export const usePortalStore = create<PortalState & PortalActions>((set) => ({
  projects: DEMO_PROJECTS,
  jobStage: null,
  jobLabel: null,
  runDemoPipeline: (label) => {
    pipelineTimers.forEach(clearTimeout)
    set({ jobStage: 'QUEUED', jobLabel: label })
    pipelineTimers = PIPELINE_SEQUENCE.map((stage, index) =>
      setTimeout(() => set({ jobStage: stage }), (index + 1) * STAGE_DURATION_MS),
    )
  },
  setJob: (stage, label) => {
    pipelineTimers.forEach(clearTimeout)
    set({ jobStage: stage, jobLabel: label })
  },
  setLifecycle: (slug, lifecycle) =>
    set((state) => ({
      projects: state.projects.map((project) => (project.slug === slug ? { ...project, lifecycle } : project)),
    })),
}))
