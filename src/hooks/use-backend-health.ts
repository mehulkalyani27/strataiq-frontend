import { useEffect, useState } from 'react'
import { ENV } from '../config/env'

export type BackendStatus = 'checking' | 'live' | 'demo'

const HEALTH_POLL_MS = 8000

export function useBackendHealth(): BackendStatus {
  const [status, setStatus] = useState<BackendStatus>('checking')

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      try {
        const response = await fetch(`${ENV.API_BASE_URL}/health`)
        if (!cancelled) setStatus(response.ok ? 'live' : 'demo')
      } catch {
        if (!cancelled) setStatus('demo')
      }
    }
    void check()
    const timer = setInterval(() => void check(), HEALTH_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return status
}
