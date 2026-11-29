import { useEffect, useState } from 'react'
import { checkHealth } from '../api/http-client'
import { ApiError } from '../api/api-error'

export type BackendHealth =
  | { status: 'checking' }
  | { status: 'live' }
  | { status: 'unreachable'; error: Error }

const HEALTH_POLL_MS = 8000

export function useBackendHealth(): BackendHealth {
  const [health, setHealth] = useState<BackendHealth>({ status: 'checking' })

  useEffect(() => {
    const controller = new AbortController()
    const check = async () => {
      try {
        await checkHealth(controller.signal)
        setHealth({ status: 'live' })
      } catch (error) {
        if (controller.signal.aborted) return
        setHealth({ status: 'unreachable', error: error instanceof Error ? error : new ApiError(0, '', String(error)) })
      }
    }
    void check()
    const timer = setInterval(() => void check(), HEALTH_POLL_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [])

  return health
}
