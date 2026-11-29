import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useBackendHealth } from '../../hooks/use-backend-health'
import { useTowerStore } from '../../store/tower-store'
import { ErrorPanel } from '../ui/error-panel'
import { ErrorBoundary } from './error-boundary'

export function AppShell() {
  const health = useBackendHealth()
  const towerId = useTowerStore((state) => state.building?.tower.id)
  useEffect(() => {
    if (health.status !== 'checking') void useTowerStore.getState().ensureLoaded()
  }, [health.status])

  const navItems = [
    ...(towerId
      ? [
          { to: `/staging/${towerId}`, label: 'HITL Staging', end: false },
          { to: `/showcase/${towerId}`, label: 'Client Showcase', end: false },
        ]
      : []),
  ]

  return (
    <div className="min-h-screen">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-3 px-4 pt-4">
        <nav className="glass pointer-events-auto flex w-full max-w-5xl items-center justify-between rounded-full py-2 pl-6 pr-5">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tracking-tight">Strata<span className="text-azure">IQ</span></span>
            <span className="eyebrow hidden sm:inline">3D studio</span>
          </NavLink>
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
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
        </nav>
        {health.status === 'unreachable' && (
          <ErrorPanel title="Backend unreachable" error={health.error} className="pointer-events-auto w-full max-w-2xl" />
        )}
      </header>
      <main>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
