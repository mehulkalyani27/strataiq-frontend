import { useEffect, useState } from 'react'
import { jobsApi } from '../api/jobs-api'
import type { PipelineJob } from '../types/contracts'

const POLL_INTERVAL_MS = 2000
const TERMINAL_STAGES: ReadonlySet<PipelineJob['stage']> = new Set(['READY', 'FAILED'])

export function usePipelineJob(jobId: string | null): PipelineJob | null {
  const [job, setJob] = useState<PipelineJob | null>(null)

  useEffect(() => {
    if (!jobId) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined

    const poll = async () => {
      try {
        const next = await jobsApi.getById(jobId, controller.signal)
        setJob(next)
        if (!TERMINAL_STAGES.has(next.stage)) timer = setTimeout(poll, POLL_INTERVAL_MS)
      } catch {
        if (!controller.signal.aborted) timer = setTimeout(poll, POLL_INTERVAL_MS)
      }
    }
    void poll()

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [jobId])

  return job
}
