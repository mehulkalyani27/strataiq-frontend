import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTowerStore } from '../../store/tower-store'
import { ErrorPanel } from '../ui/error-panel'

export function TowerGate({ children }: { children: ReactNode }) {
  const status = useTowerStore((state) => state.status)
  const error = useTowerStore((state) => state.error)
  const ensureLoaded = useTowerStore((state) => state.ensureLoaded)

  if (status === 'ready') return <>{children}</>
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-bone p-6">
      {status === 'error' ? (
        <ErrorPanel title="Tower could not be loaded" error={error} onRetry={() => void ensureLoaded()} className="w-full max-w-2xl" />
      ) : status === 'no-tower' ? (
        <div className="glass max-w-md rounded-3xl p-8 text-center">
          <h2 className="font-display text-3xl font-light">No tower yet</h2>
          <p className="mt-3 text-stone">Create your first tower in the portal to open it here.</p>
          <Link to="/" className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-accent">
            Go to the portal
          </Link>
        </div>
      ) : (
        <p className="eyebrow">Loading the tower…</p>
      )}
    </div>
  )
}
