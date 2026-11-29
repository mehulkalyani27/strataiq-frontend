import { Box } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { ErrorBoundary } from './error-boundary'

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
        <Box size={20} />
        <Link to="/" className="font-semibold">
          StrataIQ
        </Link>
      </header>
      <main className="flex-1">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
