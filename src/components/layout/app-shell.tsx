import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTowerStore } from '../../store/tower-store'
import { DEMO_SLUG } from '../../data/demo-residence'
import { useBackendHealth, type BackendStatus } from '../../hooks/use-backend-health'
import { ErrorBoundary } from './error-boundary'

const NAV_ITEMS = [
  { to: '/', label: 'Atelier Portal', end: true },
  { to: `/staging/${DEMO_SLUG}`, label: 'HITL Staging', end: false },
  { to: `/showcase/${DEMO_SLUG}`, label: 'Client Showcase', end: false },
] as const

const STATUS_COPY: Record<BackendStatus, { label: string; dot: string }> = {
  checking: { label: 'Connecting', dot: 'bg-stone' },
  live: { label: 'Live API', dot: 'bg-patina live-dot' },
  demo: { label: 'Demo mode', dot: 'bg-brass' },
}

function StatusIndicator({ status }: { status: BackendStatus }) {
  const { label, dot } = STATUS_COPY[status]
  return (
    <span className="eyebrow flex items-center gap-2" title="Backend health">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

export function AppShell() {
  const status = useBackendHealth()
  useEffect(() => {
    if (status !== 'checking') void useTowerStore.getState().ensureLoaded(status === 'live')
  }, [status])
  return (
    <div className="min-h-screen">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4">
        <nav className="glass pointer-events-auto flex w-full max-w-5xl items-center justify-between rounded-full py-2 pl-6 pr-5">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-light tracking-tight">StrataIQ</span>
            <span className="eyebrow hidden sm:inline">Atelier</span>
          </NavLink>
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-full px-3 py-1.5 text-sm transition-colors duration-300 sm:px-4 ${
                      isActive ? 'bg-ink text-paper' : 'text-stone hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <StatusIndicator status={status} />
          </div>
        </nav>
      </header>
      <main>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
