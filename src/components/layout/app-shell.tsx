import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useBackendHealth } from '../../hooks/use-backend-health'
import { useTowerStore } from '../../store/tower-store'
import { ErrorPanel } from '../ui/error-panel'
import { ErrorBoundary } from './error-boundary'
import { NavBar, type NavItem } from './nav-bar'

export function AppShell() {
  const health = useBackendHealth()
  const towerId = useTowerStore((state) => state.building?.tower.id)
  useEffect(() => {
    if (health.status !== 'checking') void useTowerStore.getState().ensureLoaded()
  }, [health.status])

  const navItems: NavItem[] = towerId
    ? [
        { to: `/staging/${towerId}`, label: 'HITL Staging', tick: '01' },
        { to: `/showcase/${towerId}`, label: 'Client Showcase', tick: '02' },
      ]
    : []

  return (
    <div className="min-h-screen">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-3 px-4 pt-4">
        <NavBar items={navItems} />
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
